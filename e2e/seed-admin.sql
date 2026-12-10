-- ============================================================================
-- Seed manual de usuario administrador — pruebas E2E BG Aquarium
-- ============================================================================
-- USO (opcional):
--   1) Arrancar auth-service UNA vez para que Hibernate cree el esquema
--      (spring.jpa.hibernate.ddl-auto=update crea la tabla `users` en db_auth).
--   2) Ejecutar este script contra MySQL (Workbench, consola, etc.).
--
-- Credenciales resultantes:
--   email:    admin@bgaquarium.cl
--   password: Admin12345   (hash BCrypt de abajo)
--
-- NOTA: al insertar el admin por SQL, la regla "el primer usuario registrado
-- queda ADMIN" ya queda consumida; los usuarios que se registren desde la web
-- obtendrán rol USUARIO (lo cual es lo esperado).
-- ============================================================================

USE db_auth;

INSERT INTO users (nombre, email, password_hash, rol, created_at, updated_at)
SELECT
    'Administrador',
    'admin@bgaquarium.cl',
    '$2a$10$6nJMkyUXMSezd4YDK54It.4dj2mXfuukr6fOBtgxoDyM5bkn6XPeG',
    'ADMIN',
    NOW(),
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE email = 'admin@bgaquarium.cl'
);

-- Verificación
SELECT id, nombre, email, rol FROM users WHERE email = 'admin@bgaquarium.cl';
