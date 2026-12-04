-- QA M4: Global Admin could not open /reports because `global:app:reports:view` (030) was
-- seeded as a permission but never granted to the Global Admin role.

INSERT INTO "user".permissions (permission_string, description)
VALUES (
    'global:app:reports:view',
    'View learning activity reports (course visits and content engagement).'
)
ON CONFLICT (permission_string) DO NOTHING;

INSERT INTO "user".rbac_role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM "user".app_roles r
JOIN "user".permissions p ON p.permission_string = 'global:app:reports:view'
WHERE r.name = 'Global Admin'
ON CONFLICT (role_id, permission_id) DO NOTHING;
