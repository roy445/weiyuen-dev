-- Browser roles never access administrative, analytics, contact, media or order data.
CREATE POLICY deny_admin_activity_logs_browser ON public.admin_activity_logs FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_admin_sessions_browser ON public.admin_sessions FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_admins_browser ON public.admins FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_analytics_daily_stats_browser ON public.analytics_daily_stats FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_analytics_events_browser ON public.analytics_events FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_contact_messages_browser ON public.contact_messages FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_media_assets_browser ON public.media_assets FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_order_messages_browser ON public.order_messages FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_orders_browser ON public.orders FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
