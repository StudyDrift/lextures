-- Companion to: 494_global_admin_reports_view.sql

DELETE FROM "user".rbac_role_permissions rp
USING "user".app_roles r, "user".permissions p
WHERE rp.role_id = r.id
  AND rp.permission_id = p.id
  AND r.name = 'Global Admin'
  AND p.permission_string = 'global:app:reports:view';
