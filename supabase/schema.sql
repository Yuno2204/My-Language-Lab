-- ============================================================================
-- MY LANGUAGE LAB - TOÀN BỘ DATABASE SCHEMA, BẢO MẬT RLS & WHITELIST 5 EMAIL
-- Chạy toàn bộ file này 1 lần trong Supabase -> SQL Editor
-- LƯU Ý: Hãy sửa email admin của bạn ở dòng cuối cùng trước khi bấm Run!
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. HÀM DÙNG CHUNG
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. BẢNG WHITELIST TỐI ĐA 5 EMAIL (allowed_emails)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.allowed_emails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  note text,
  created_at timestamptz NOT NULL DEFAULT NOW()
);

-- Ràng buộc cứng: chuẩn hóa email chữ thường & chặn thêm quá 5 dòng
CREATE OR REPLACE FUNCTION public.enforce_allowed_emails_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  total_count integer;
BEGIN
  NEW.email := LOWER(TRIM(NEW.email));
  IF TG_OP = 'INSERT' THEN
    SELECT COUNT(*) INTO total_count FROM public.allowed_emails;
    IF total_count >= 5 THEN
      RAISE EXCEPTION 'Whitelist giới hạn tối đa 5 email. Vui lòng xóa bớt trước khi thêm mới.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_allowed_emails_limit ON public.allowed_emails;
CREATE TRIGGER trg_enforce_allowed_emails_limit
  BEFORE INSERT OR UPDATE ON public.allowed_emails
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_allowed_emails_limit();

-- Hàm kiểm tra quyền Admin & Whitelist (tránh vòng lặp RLS)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.allowed_emails
    WHERE email = LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', '')))
      AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_whitelisted_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.allowed_emails
    WHERE email = LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', '')))
  );
$$;

ALTER TABLE public.allowed_emails ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "allowed_emails_select" ON public.allowed_emails;
CREATE POLICY "allowed_emails_select" ON public.allowed_emails
  FOR SELECT TO authenticated
  USING (
    email = LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', '')))
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "allowed_emails_admin_insert" ON public.allowed_emails;
CREATE POLICY "allowed_emails_admin_insert" ON public.allowed_emails
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "allowed_emails_admin_update" ON public.allowed_emails;
CREATE POLICY "allowed_emails_admin_update" ON public.allowed_emails
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "allowed_emails_admin_delete" ON public.allowed_emails;
CREATE POLICY "allowed_emails_admin_delete" ON public.allowed_emails
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 3. BẢNG HỒ SƠ NGƯỜI DÙNG (profiles) & CỔNG CHẶN ĐĂNG KÝ TỰ DO
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  display_name text,
  preferred_ai_provider text NOT NULL DEFAULT 'gemini'
    CHECK (preferred_ai_provider IN ('gemini', 'openai', 'claude', 'local')),
  local_llm_url text,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Chặn ngay ở tầng Auth nếu email không có trong allowed_emails
CREATE OR REPLACE FUNCTION public.check_whitelist_before_signup()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.allowed_emails
    WHERE email = LOWER(TRIM(NEW.email))
  ) THEN
    RAISE EXCEPTION 'Email % không nằm trong danh sách 5 tài khoản được phép.', COALESCE(NEW.email, '');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_check_whitelist_before_signup ON auth.users;
CREATE TRIGGER trg_check_whitelist_before_signup
  BEFORE INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.check_whitelist_before_signup();

-- Tự tạo profile sau khi user được phép đăng ký
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (
    NEW.id,
    LOWER(TRIM(NEW.email)),
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_on_auth_user_created ON auth.users;
CREATE TRIGGER trg_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_own_select" ON public.profiles;
CREATE POLICY "profiles_own_select" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id AND public.is_whitelisted_user());

DROP POLICY IF EXISTS "profiles_own_update" ON public.profiles;
CREATE POLICY "profiles_own_update" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id AND public.is_whitelisted_user())
  WITH CHECK (auth.uid() = id AND public.is_whitelisted_user());

-- ----------------------------------------------------------------------------
-- 4. BẢNG TÀI LIỆU / VIDEO / GIÁO TRÌNH NGUỒN (4 PHÂN KHU)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  section text NOT NULL CHECK (section IN ('video_learning', 'hsk_exam', 'work_chinese', 'personal_library')),
  workspace_type text NOT NULL DEFAULT 'personal' CHECK (workspace_type IN ('personal', 'work')),
  is_confidential boolean NOT NULL DEFAULT false,
  source_type text NOT NULL CHECK (
    source_type IN ('text', 'pdf', 'docx', 'xlsx', 'pptx', 'image', 'video_link', 'video_file', 'audio_file')
  ),
  title text NOT NULL,
  description text,
  original_url text,
  storage_path text,
  raw_content text,
  summary text,
  language text NOT NULL DEFAULT 'zh' CHECK (language IN ('zh', 'en', 'mixed')),
  hsk_level text,
  processing_status text NOT NULL DEFAULT 'draft' CHECK (
    processing_status IN ('draft', 'processing', 'subtitle_review', 'confirmed', 'completed', 'error')
  ),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_sources_updated_at ON public.sources;
CREATE TRIGGER trg_sources_updated_at
  BEFORE UPDATE ON public.sources
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.sources ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "sources_own_all" ON public.sources;
CREATE POLICY "sources_own_all" ON public.sources
  FOR ALL TO authenticated
  USING (auth.uid() = user_id AND public.is_whitelisted_user())
  WITH CHECK (auth.uid() = user_id AND public.is_whitelisted_user());

-- Chia nhỏ tài liệu dài (Chunking)
CREATE TABLE IF NOT EXISTS public.source_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  source_id uuid NOT NULL REFERENCES public.sources(id) ON DELETE CASCADE,
  chunk_index integer NOT NULL,
  content text NOT NULL,
  summary text,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  UNIQUE (source_id, chunk_index)
);

ALTER TABLE public.source_chunks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "source_chunks_own_all" ON public.source_chunks;
CREATE POLICY "source_chunks_own_all" ON public.source_chunks
  FOR ALL TO authenticated
  USING (auth.uid() = user_id AND public.is_whitelisted_user())
  WITH CHECK (auth.uid() = user_id AND public.is_whitelisted_user());

-- Bóc tách cụm từ, câu, thuật ngữ, kiến thức cốt lõi
CREATE TABLE IF NOT EXISTS public.source_extracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  source_id uuid NOT NULL REFERENCES public.sources(id) ON DELETE CASCADE,
  extract_type text NOT NULL CHECK (extract_type IN ('phrase', 'sentence', 'terminology', 'core_knowledge', 'quiz_prompt')),
  content text NOT NULL,
  pinyin text,
  meaning_vi text,
  note text,
  created_at timestamptz NOT NULL DEFAULT NOW()
);

ALTER TABLE public.source_extracts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "source_extracts_own_all" ON public.source_extracts;
CREATE POLICY "source_extracts_own_all" ON public.source_extracts
  FOR ALL TO authenticated
  USING (auth.uid() = user_id AND public.is_whitelisted_user())
  WITH CHECK (auth.uid() = user_id AND public.is_whitelisted_user());

-- Sổ tay ngữ pháp
CREATE TABLE IF NOT EXISTS public.grammar_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  source_id uuid REFERENCES public.sources(id) ON DELETE SET NULL,
  workspace_type text NOT NULL DEFAULT 'personal' CHECK (workspace_type IN ('personal', 'work')),
  pattern text NOT NULL,
  explanation_vi text NOT NULL,
  examples jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT NOW()
);

ALTER TABLE public.grammar_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "grammar_notes_own_all" ON public.grammar_notes;
CREATE POLICY "grammar_notes_own_all" ON public.grammar_notes
  FOR ALL TO authenticated
  USING (auth.uid() = user_id AND public.is_whitelisted_user())
  WITH CHECK (auth.uid() = user_id AND public.is_whitelisted_user());

-- ----------------------------------------------------------------------------
-- 5. VIDEO, PHỤ ĐỀ (SUBTITLE EDITOR) & TỪ ĐIỂN RIÊNG (GIAI ĐOẠN 2)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subtitles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  source_id uuid NOT NULL REFERENCES public.sources(id) ON DELETE CASCADE,
  line_index integer NOT NULL,
  start_ms integer NOT NULL DEFAULT 0,
  end_ms integer NOT NULL DEFAULT 0,
  speaker text,
  text_original text NOT NULL,
  pinyin text,
  meaning_vi text,
  meaning_en text,
  confidence real,
  is_flagged boolean NOT NULL DEFAULT false,
  is_confirmed boolean NOT NULL DEFAULT false,
  word_timestamps jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW(),
  UNIQUE (source_id, line_index)
);

DROP TRIGGER IF EXISTS trg_subtitles_updated_at ON public.subtitles;
CREATE TRIGGER trg_subtitles_updated_at
  BEFORE UPDATE ON public.subtitles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.subtitles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "subtitles_own_all" ON public.subtitles;
CREATE POLICY "subtitles_own_all" ON public.subtitles
  FOR ALL TO authenticated
  USING (auth.uid() = user_id AND public.is_whitelisted_user())
  WITH CHECK (auth.uid() = user_id AND public.is_whitelisted_user());

CREATE TABLE IF NOT EXISTS public.custom_dictionary (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  workspace_type text NOT NULL DEFAULT 'personal' CHECK (workspace_type IN ('personal', 'work')),
  term text NOT NULL,
  language text NOT NULL DEFAULT 'zh' CHECK (language IN ('zh', 'en')),
  pinyin text,
  meaning_vi text,
  domain text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT NOW()
);

ALTER TABLE public.custom_dictionary ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "custom_dictionary_own_all" ON public.custom_dictionary;
CREATE POLICY "custom_dictionary_own_all" ON public.custom_dictionary
  FOR ALL TO authenticated
  USING (auth.uid() = user_id AND public.is_whitelisted_user())
  WITH CHECK (auth.uid() = user_id AND public.is_whitelisted_user());

-- ----------------------------------------------------------------------------
-- 6. KHO TỪ VỰNG TRUNG TÂM & CROSS-SOURCE LEARNING
--    (Cập nhật theo yêu cầu: term + language + pinyin tùy chọn cho Pinyin/IPA)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vocabulary (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  term text NOT NULL,
  language text NOT NULL DEFAULT 'zh' CHECK (language IN ('zh', 'en')),
  pinyin text,
  meaning_vi text NOT NULL,
  meaning_en text,
  part_of_speech text,
  usage_note text,
  related_words jsonb NOT NULL DEFAULT '[]'::jsonb,
  hsk_level text,
  audio_url text,
  has_confidential_source boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, term, language)
);

DROP TRIGGER IF EXISTS trg_vocabulary_updated_at ON public.vocabulary;
CREATE TRIGGER trg_vocabulary_updated_at
  BEFORE UPDATE ON public.vocabulary
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.vocabulary ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "vocabulary_own_all" ON public.vocabulary;
CREATE POLICY "vocabulary_own_all" ON public.vocabulary
  FOR ALL TO authenticated
  USING (auth.uid() = user_id AND public.is_whitelisted_user())
  WITH CHECK (auth.uid() = user_id AND public.is_whitelisted_user());

-- Bảng nối Cross-source Learning: 1 từ liên kết tới mọi nguồn xuất hiện
CREATE TABLE IF NOT EXISTS public.word_occurrences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  vocabulary_id uuid NOT NULL REFERENCES public.vocabulary(id) ON DELETE CASCADE,
  source_id uuid NOT NULL REFERENCES public.sources(id) ON DELETE CASCADE,
  subtitle_id uuid REFERENCES public.subtitles(id) ON DELETE SET NULL,
  chunk_id uuid REFERENCES public.source_chunks(id) ON DELETE SET NULL,
  example_sentence text NOT NULL,
  example_pinyin text,
  example_meaning_vi text,
  context_note text,
  created_at timestamptz NOT NULL DEFAULT NOW()
);

ALTER TABLE public.word_occurrences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "word_occurrences_own_all" ON public.word_occurrences;
CREATE POLICY "word_occurrences_own_all" ON public.word_occurrences
  FOR ALL TO authenticated
  USING (auth.uid() = user_id AND public.is_whitelisted_user())
  WITH CHECK (auth.uid() = user_id AND public.is_whitelisted_user());

-- ----------------------------------------------------------------------------
-- 7. BÀI TẬP & ÔN TẬP NGẮT QUÃNG SRS (GIAI ĐOẠN 3)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  exercise_type text NOT NULL CHECK (
    exercise_type IN (
      'shadowing',
      'fill_blank',
      'multiple_choice',
      'sentence_order',
      'translation',
      'sentence_rewrite',
      'comprehension',
      'matching_advanced'
    )
  ),
  source_ids uuid[] NOT NULL DEFAULT '{}',
  is_cross_source boolean NOT NULL DEFAULT false,
  difficulty text NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT NOW()
);

ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "exercises_own_all" ON public.exercises;
CREATE POLICY "exercises_own_all" ON public.exercises
  FOR ALL TO authenticated
  USING (auth.uid() = user_id AND public.is_whitelisted_user())
  WITH CHECK (auth.uid() = user_id AND public.is_whitelisted_user());

CREATE TABLE IF NOT EXISTS public.exercise_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  score real,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  ai_feedback jsonb NOT NULL DEFAULT '{}'::jsonb,
  error_tags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT NOW()
);

ALTER TABLE public.exercise_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "exercise_attempts_own_all" ON public.exercise_attempts;
CREATE POLICY "exercise_attempts_own_all" ON public.exercise_attempts
  FOR ALL TO authenticated
  USING (auth.uid() = user_id AND public.is_whitelisted_user())
  WITH CHECK (auth.uid() = user_id AND public.is_whitelisted_user());

CREATE TABLE IF NOT EXISTS public.srs_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  vocabulary_id uuid NOT NULL REFERENCES public.vocabulary(id) ON DELETE CASCADE,
  ease_factor real NOT NULL DEFAULT 2.5,
  interval_days integer NOT NULL DEFAULT 0,
  repetitions integer NOT NULL DEFAULT 0,
  lapses integer NOT NULL DEFAULT 0,
  due_at timestamptz NOT NULL DEFAULT NOW(),
  last_reviewed_at timestamptz,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'learning', 'review', 'mastered')),
  UNIQUE (user_id, vocabulary_id)
);

ALTER TABLE public.srs_cards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "srs_cards_own_all" ON public.srs_cards;
CREATE POLICY "srs_cards_own_all" ON public.srs_cards
  FOR ALL TO authenticated
  USING (auth.uid() = user_id AND public.is_whitelisted_user())
  WITH CHECK (auth.uid() = user_id AND public.is_whitelisted_user());

-- ----------------------------------------------------------------------------
-- 8. CHỈ MỤC TÌM KIẾM NHANH (INDEXES)
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_sources_user_section ON public.sources(user_id, section);
CREATE INDEX IF NOT EXISTS idx_vocabulary_user_term ON public.vocabulary(user_id, term);
CREATE INDEX IF NOT EXISTS idx_word_occurrences_vocab ON public.word_occurrences(vocabulary_id);
CREATE INDEX IF NOT EXISTS idx_word_occurrences_source ON public.word_occurrences(source_id);
CREATE INDEX IF NOT EXISTS idx_srs_cards_due ON public.srs_cards(user_id, due_at);

-- ----------------------------------------------------------------------------
-- 9. KHO LƯU TRỮ FILE (SUPABASE STORAGE BUCKET)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('learning-materials', 'learning-materials', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "storage_own_objects_select" ON storage.objects;
CREATE POLICY "storage_own_objects_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'learning-materials'
    AND public.is_whitelisted_user()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "storage_own_objects_insert" ON storage.objects;
CREATE POLICY "storage_own_objects_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'learning-materials'
    AND public.is_whitelisted_user()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "storage_own_objects_update" ON storage.objects;
CREATE POLICY "storage_own_objects_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'learning-materials'
    AND public.is_whitelisted_user()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "storage_own_objects_delete" ON storage.objects;
CREATE POLICY "storage_own_objects_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'learning-materials'
    AND public.is_whitelisted_user()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ----------------------------------------------------------------------------
-- 10. THÊM EMAIL ADMIN ĐẦU TIÊN VÀO WHITELIST (BẮT BUỘC ĐỔI THÀNH EMAIL CỦA BẠN)
-- ----------------------------------------------------------------------------
INSERT INTO public.allowed_emails (email, role, note)
VALUES ('adbemnwy@gmail.com', 'admin', 'Tài khoản quản trị chính')
ON CONFLICT (email) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 11. CẤP QUYỀN API CHO AUTHENTICATED & SERVICE_ROLE (BẮT BUỘC VỚI SUPABASE MỚI)
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO authenticated;
