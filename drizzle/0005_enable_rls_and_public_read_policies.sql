-- Enable RLS on all application tables. Browser roles receive only the
-- explicit public SELECT policies below; server-side DATABASE_URL access is
-- unchanged.
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_daily_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_tag_relations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY public_project_read ON public.projects FOR SELECT TO anon, authenticated USING (deleted_at IS NULL AND (status = 'published' OR (status = 'in_development' AND is_public_when_in_development = true)));
CREATE POLICY public_project_category_read ON public.project_categories FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.category_id = project_categories.id AND p.deleted_at IS NULL AND (p.status = 'published' OR (p.status = 'in_development' AND p.is_public_when_in_development = true))));
CREATE POLICY public_project_translation_read ON public.project_translations FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_translations.project_id AND p.deleted_at IS NULL AND (p.status = 'published' OR (p.status = 'in_development' AND p.is_public_when_in_development = true))));
CREATE POLICY public_project_image_read ON public.project_images FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_images.project_id AND p.deleted_at IS NULL AND (p.status = 'published' OR (p.status = 'in_development' AND p.is_public_when_in_development = true))));
CREATE POLICY public_project_tag_relation_read ON public.project_tag_relations FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_tag_relations.project_id AND p.deleted_at IS NULL AND (p.status = 'published' OR (p.status = 'in_development' AND p.is_public_when_in_development = true))));
CREATE POLICY public_project_tag_read ON public.project_tags FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.project_tag_relations r JOIN public.projects p ON p.id = r.project_id WHERE r.tag_id = project_tags.id AND p.deleted_at IS NULL AND (p.status = 'published' OR (p.status = 'in_development' AND p.is_public_when_in_development = true))));
CREATE POLICY public_skill_category_read ON public.skill_categories FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.skills s WHERE s.category_id = skill_categories.id AND s.is_public = true));
CREATE POLICY public_skill_read ON public.skills FOR SELECT TO anon, authenticated USING (is_public = true);
CREATE POLICY public_service_read ON public.services FOR SELECT TO anon, authenticated USING (is_public = true);
CREATE POLICY public_site_setting_read ON public.site_settings FOR SELECT TO anon, authenticated USING (key IN ('bio', 'contact_email', 'default_locale', 'display_name', 'github_url', 'hero_text', 'philosophy', 'seo_description', 'seo_title', 'site_name', 'site_status', 'status_message_en', 'status_message_zh', 'tagline', 'title', 'vision'));
