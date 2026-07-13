
CREATE POLICY "admins upload mod images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'mod-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update mod images" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'mod-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins delete mod images" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'mod-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins read mod images" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'mod-images' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "admins upload mod files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'mod-files' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update mod files" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'mod-files' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins delete mod files" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'mod-files' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins read mod files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'mod-files' AND public.has_role(auth.uid(), 'admin'));
