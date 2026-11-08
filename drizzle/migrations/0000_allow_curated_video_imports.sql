CREATE OR REPLACE FUNCTION public.enforce_daily_upload_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  today_count int;
BEGIN
  IF COALESCE(NEW.tags, '{}'::text[]) @> ARRAY['external-curated']::text[] THEN
    RETURN NEW;
  END IF;

  SELECT count(*) INTO today_count
  FROM public.videos
  WHERE user_id = NEW.user_id
    AND created_at >= date_trunc('day', now() at time zone 'utc');
  IF today_count >= 7 THEN
    RAISE EXCEPTION 'Daily upload limit reached: you can publish 7 videos or shorts per day.';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.award_upload_tokens()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  reward integer;
  already_today int;
BEGIN
  IF COALESCE(NEW.tags, '{}'::text[]) @> ARRAY['external-curated']::text[] THEN
    RETURN NEW;
  END IF;

  reward := CASE WHEN NEW.is_short THEN 30 ELSE 50 END;

  SELECT count(*) INTO already_today
  FROM public.token_transactions
  WHERE to_user_id = NEW.user_id
    AND type = CASE WHEN NEW.is_short THEN 'upload_short' ELSE 'upload_long' END
    AND created_at::date = (now() at time zone 'utc')::date;

  IF already_today > 0 THEN RETURN NEW; END IF;

  INSERT INTO public.user_tokens(user_id) VALUES (NEW.user_id) ON CONFLICT DO NOTHING;
  UPDATE public.user_tokens
    SET balance = COALESCE(balance,0) + reward,
        total_earned = COALESCE(total_earned,0) + reward,
        updated_at = now()
    WHERE user_id = NEW.user_id;

  INSERT INTO public.token_transactions(from_user_id, to_user_id, amount, type, video_id, status)
  VALUES (NULL, NEW.user_id, reward,
          CASE WHEN NEW.is_short THEN 'upload_short' ELSE 'upload_long' END,
          NEW.id, 'completed');

  RETURN NEW;
END;
$function$;