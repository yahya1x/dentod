export function getTenantDDL(schema: string): string {
  const sql = `
-- ============================================================
-- TENANT SCHEMA: {SCHEMA}
-- ============================================================

CREATE SCHEMA IF NOT EXISTS "{SCHEMA}";

-- ------------------------------------------------------------
-- users
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".users (
  id               TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email            TEXT        NOT NULL UNIQUE,
  name             TEXT        NOT NULL,
  role             TEXT        NOT NULL DEFAULT 'staff',
  password_hash    TEXT        NOT NULL,
  avatar_url       TEXT,
  specialization   TEXT,
  qualification    TEXT,
  experience_years INT,
  bio              TEXT,
  languages        TEXT,
  is_active        BOOLEAN     NOT NULL DEFAULT true,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS users_email_idx ON "{SCHEMA}".users (email);
CREATE INDEX IF NOT EXISTS users_role_idx  ON "{SCHEMA}".users (role);

-- ------------------------------------------------------------
-- patients
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".patients (
  id                  TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  full_name           TEXT        NOT NULL,
  email               TEXT,
  phone               TEXT,
  date_of_birth       DATE,
  gender              TEXT,
  address             TEXT,
  medical_history     TEXT,
  allergies           TEXT,
  blood_type          TEXT,
  emergency_contact   TEXT,
  notes               TEXT,
  password_hash       TEXT,
  reset_token         TEXT,
  reset_token_expires TIMESTAMPTZ,
  is_active           BOOLEAN     NOT NULL DEFAULT true,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Patient-portal columns (idempotent; also migrates pre-existing tenant schemas)
ALTER TABLE "{SCHEMA}".patients ADD COLUMN IF NOT EXISTS password_hash       TEXT;
ALTER TABLE "{SCHEMA}".patients ADD COLUMN IF NOT EXISTS reset_token         TEXT;
ALTER TABLE "{SCHEMA}".patients ADD COLUMN IF NOT EXISTS reset_token_expires TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS patients_email_idx ON "{SCHEMA}".patients (email);
CREATE INDEX IF NOT EXISTS patients_phone_idx ON "{SCHEMA}".patients (phone);
CREATE INDEX IF NOT EXISTS patients_name_idx  ON "{SCHEMA}".patients (full_name);

-- ------------------------------------------------------------
-- intake_forms
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".intake_forms (
  id          TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  patient_id  TEXT        NOT NULL REFERENCES "{SCHEMA}".patients (id) ON DELETE CASCADE,
  data        JSONB       NOT NULL DEFAULT '{}',
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS intake_forms_patient_id_idx ON "{SCHEMA}".intake_forms (patient_id);

-- ------------------------------------------------------------
-- services
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".services (
  id           TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name         TEXT        NOT NULL,
  description  TEXT,
  duration_min INT         NOT NULL DEFAULT 30,
  price        NUMERIC(10,2) NOT NULL DEFAULT 0,
  color        TEXT        DEFAULT '#6366f1',
  is_active    BOOLEAN     NOT NULL DEFAULT true,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS services_is_active_idx ON "{SCHEMA}".services (is_active);

-- ------------------------------------------------------------
-- working_hours
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".working_hours (
  id          TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  doctor_id   TEXT        REFERENCES "{SCHEMA}".users (id) ON DELETE SET NULL,
  day_of_week INT         NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time  TIME        NOT NULL,
  end_time    TIME        NOT NULL,
  is_active   BOOLEAN     NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS working_hours_doctor_id_idx ON "{SCHEMA}".working_hours (doctor_id);
CREATE INDEX IF NOT EXISTS working_hours_day_idx       ON "{SCHEMA}".working_hours (day_of_week);

-- ------------------------------------------------------------
-- appointments
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".appointments (
  id           TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  patient_id   TEXT        NOT NULL REFERENCES "{SCHEMA}".patients (id) ON DELETE CASCADE,
  doctor_id    TEXT        REFERENCES "{SCHEMA}".users (id) ON DELETE SET NULL,
  service_id   TEXT        REFERENCES "{SCHEMA}".services (id) ON DELETE SET NULL,
  starts_at    TIMESTAMPTZ NOT NULL,
  ends_at      TIMESTAMPTZ NOT NULL,
  status       TEXT        NOT NULL DEFAULT 'scheduled',
  notes        TEXT,
  created_by   TEXT        REFERENCES "{SCHEMA}".users (id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS appointments_patient_id_idx  ON "{SCHEMA}".appointments (patient_id);
CREATE INDEX IF NOT EXISTS appointments_doctor_id_idx   ON "{SCHEMA}".appointments (doctor_id);
CREATE INDEX IF NOT EXISTS appointments_starts_at_idx   ON "{SCHEMA}".appointments (starts_at);
CREATE INDEX IF NOT EXISTS appointments_status_idx      ON "{SCHEMA}".appointments (status);

-- ------------------------------------------------------------
-- dental_charts
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".dental_charts (
  id          TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  patient_id  TEXT        NOT NULL UNIQUE REFERENCES "{SCHEMA}".patients (id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS dental_charts_patient_id_idx ON "{SCHEMA}".dental_charts (patient_id);

-- ------------------------------------------------------------
-- tooth_conditions
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".tooth_conditions (
  id             TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  chart_id       TEXT        NOT NULL REFERENCES "{SCHEMA}".dental_charts (id) ON DELETE CASCADE,
  tooth_number   INT         NOT NULL,
  surface        TEXT,
  condition      TEXT        NOT NULL,
  notes          TEXT,
  recorded_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tooth_conditions_chart_id_idx    ON "{SCHEMA}".tooth_conditions (chart_id);
CREATE INDEX IF NOT EXISTS tooth_conditions_tooth_num_idx   ON "{SCHEMA}".tooth_conditions (tooth_number);

-- ------------------------------------------------------------
-- treatment_plans
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".treatment_plans (
  id           TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  patient_id   TEXT        NOT NULL REFERENCES "{SCHEMA}".patients (id) ON DELETE CASCADE,
  title        TEXT        NOT NULL,
  description  TEXT,
  status       TEXT        NOT NULL DEFAULT 'draft',
  created_by   TEXT        REFERENCES "{SCHEMA}".users (id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS treatment_plans_patient_id_idx ON "{SCHEMA}".treatment_plans (patient_id);
CREATE INDEX IF NOT EXISTS treatment_plans_status_idx     ON "{SCHEMA}".treatment_plans (status);
CREATE INDEX IF NOT EXISTS treatment_plans_created_by_idx ON "{SCHEMA}".treatment_plans (created_by);

-- ------------------------------------------------------------
-- treatment_sessions
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".treatment_sessions (
  id              TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  plan_id         TEXT        NOT NULL REFERENCES "{SCHEMA}".treatment_plans (id) ON DELETE CASCADE,
  appointment_id  TEXT        REFERENCES "{SCHEMA}".appointments (id) ON DELETE SET NULL,
  session_number  INT         NOT NULL DEFAULT 1,
  notes           TEXT,
  status          TEXT        NOT NULL DEFAULT 'pending',
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS treatment_sessions_plan_id_idx        ON "{SCHEMA}".treatment_sessions (plan_id);
CREATE INDEX IF NOT EXISTS treatment_sessions_appointment_id_idx ON "{SCHEMA}".treatment_sessions (appointment_id);

-- ------------------------------------------------------------
-- clinical_notes
-- Note: NO patient_id column — linked via appointment only
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".clinical_notes (
  id              TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  appointment_id  TEXT        NOT NULL REFERENCES "{SCHEMA}".appointments (id) ON DELETE CASCADE,
  doctor_id       TEXT        REFERENCES "{SCHEMA}".users (id) ON DELETE SET NULL,
  subjective      TEXT,
  objective       TEXT,
  assessment      TEXT,
  plan            TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS clinical_notes_appointment_id_idx ON "{SCHEMA}".clinical_notes (appointment_id);
CREATE INDEX IF NOT EXISTS clinical_notes_doctor_id_idx      ON "{SCHEMA}".clinical_notes (doctor_id);

-- ------------------------------------------------------------
-- prescriptions
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".prescriptions (
  id              TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  patient_id      TEXT        NOT NULL REFERENCES "{SCHEMA}".patients (id) ON DELETE CASCADE,
  appointment_id  TEXT        REFERENCES "{SCHEMA}".appointments (id) ON DELETE SET NULL,
  doctor_id       TEXT        REFERENCES "{SCHEMA}".users (id) ON DELETE SET NULL,
  medications     JSONB       NOT NULL DEFAULT '[]',
  notes           TEXT,
  issued_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS prescriptions_patient_id_idx     ON "{SCHEMA}".prescriptions (patient_id);
CREATE INDEX IF NOT EXISTS prescriptions_appointment_id_idx ON "{SCHEMA}".prescriptions (appointment_id);
CREATE INDEX IF NOT EXISTS prescriptions_doctor_id_idx      ON "{SCHEMA}".prescriptions (doctor_id);

-- ------------------------------------------------------------
-- xrays
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".xrays (
  id              TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  patient_id      TEXT        NOT NULL REFERENCES "{SCHEMA}".patients (id) ON DELETE CASCADE,
  appointment_id  TEXT        REFERENCES "{SCHEMA}".appointments (id) ON DELETE SET NULL,
  url             TEXT        NOT NULL,
  type            TEXT,
  notes           TEXT,
  taken_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS xrays_patient_id_idx     ON "{SCHEMA}".xrays (patient_id);
CREATE INDEX IF NOT EXISTS xrays_appointment_id_idx ON "{SCHEMA}".xrays (appointment_id);

-- ------------------------------------------------------------
-- post_op_templates
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".post_op_templates (
  id          TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title       TEXT        NOT NULL,
  content     TEXT        NOT NULL,
  service_id  TEXT        REFERENCES "{SCHEMA}".services (id) ON DELETE SET NULL,
  is_default  BOOLEAN     NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS post_op_templates_service_id_idx ON "{SCHEMA}".post_op_templates (service_id);

-- ------------------------------------------------------------
-- post_op_instructions
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".post_op_instructions (
  id              TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  patient_id      TEXT        NOT NULL REFERENCES "{SCHEMA}".patients (id) ON DELETE CASCADE,
  appointment_id  TEXT        REFERENCES "{SCHEMA}".appointments (id) ON DELETE SET NULL,
  template_id     TEXT        REFERENCES "{SCHEMA}".post_op_templates (id) ON DELETE SET NULL,
  content         TEXT        NOT NULL,
  sent_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS post_op_instructions_patient_id_idx     ON "{SCHEMA}".post_op_instructions (patient_id);
CREATE INDEX IF NOT EXISTS post_op_instructions_appointment_id_idx ON "{SCHEMA}".post_op_instructions (appointment_id);

-- ------------------------------------------------------------
-- invoices
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".invoices (
  id              TEXT           PRIMARY KEY DEFAULT gen_random_uuid()::text,
  patient_id      TEXT           NOT NULL REFERENCES "{SCHEMA}".patients (id) ON DELETE CASCADE,
  appointment_id  TEXT           REFERENCES "{SCHEMA}".appointments (id) ON DELETE SET NULL,
  invoice_number  TEXT           NOT NULL UNIQUE,
  status          TEXT           NOT NULL DEFAULT 'draft',
  subtotal        NUMERIC(12,2)  NOT NULL DEFAULT 0,
  discount        NUMERIC(12,2)  NOT NULL DEFAULT 0,
  tax             NUMERIC(12,2)  NOT NULL DEFAULT 0,
  total           NUMERIC(12,2)  NOT NULL DEFAULT 0,
  notes           TEXT,
  due_date        DATE,
  issued_at       TIMESTAMPTZ    NOT NULL DEFAULT now(),
  created_at      TIMESTAMPTZ    NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ    NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS invoices_patient_id_idx     ON "{SCHEMA}".invoices (patient_id);
CREATE INDEX IF NOT EXISTS invoices_appointment_id_idx ON "{SCHEMA}".invoices (appointment_id);
CREATE INDEX IF NOT EXISTS invoices_status_idx         ON "{SCHEMA}".invoices (status);
CREATE INDEX IF NOT EXISTS invoices_issued_at_idx      ON "{SCHEMA}".invoices (issued_at);

-- ------------------------------------------------------------
-- invoice_items
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".invoice_items (
  id           TEXT           PRIMARY KEY DEFAULT gen_random_uuid()::text,
  invoice_id   TEXT           NOT NULL REFERENCES "{SCHEMA}".invoices (id) ON DELETE CASCADE,
  service_id   TEXT           REFERENCES "{SCHEMA}".services (id) ON DELETE SET NULL,
  description  TEXT           NOT NULL,
  quantity     INT            NOT NULL DEFAULT 1,
  unit_price   NUMERIC(12,2)  NOT NULL DEFAULT 0,
  total        NUMERIC(12,2)  NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ    NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS invoice_items_invoice_id_idx ON "{SCHEMA}".invoice_items (invoice_id);
CREATE INDEX IF NOT EXISTS invoice_items_service_id_idx ON "{SCHEMA}".invoice_items (service_id);

-- ------------------------------------------------------------
-- payments
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".payments (
  id             TEXT           PRIMARY KEY DEFAULT gen_random_uuid()::text,
  invoice_id     TEXT           NOT NULL REFERENCES "{SCHEMA}".invoices (id) ON DELETE CASCADE,
  amount         NUMERIC(12,2)  NOT NULL,
  method         TEXT           NOT NULL DEFAULT 'cash',
  reference      TEXT,
  notes          TEXT,
  paid_at        TIMESTAMPTZ    NOT NULL DEFAULT now(),
  created_at     TIMESTAMPTZ    NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS payments_invoice_id_idx ON "{SCHEMA}".payments (invoice_id);
CREATE INDEX IF NOT EXISTS payments_paid_at_idx    ON "{SCHEMA}".payments (paid_at);

-- ------------------------------------------------------------
-- reminders
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "{SCHEMA}".reminders (
  id              TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
  appointment_id  TEXT        NOT NULL REFERENCES "{SCHEMA}".appointments (id) ON DELETE CASCADE,
  patient_id      TEXT        NOT NULL REFERENCES "{SCHEMA}".patients (id) ON DELETE CASCADE,
  channel         TEXT        NOT NULL DEFAULT 'email',
  status          TEXT        NOT NULL DEFAULT 'pending',
  scheduled_for   TIMESTAMPTZ NOT NULL,
  sent_at         TIMESTAMPTZ,
  error           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reminders_appointment_id_idx ON "{SCHEMA}".reminders (appointment_id);
CREATE INDEX IF NOT EXISTS reminders_patient_id_idx     ON "{SCHEMA}".reminders (patient_id);
CREATE INDEX IF NOT EXISTS reminders_scheduled_for_idx  ON "{SCHEMA}".reminders (scheduled_for);
CREATE INDEX IF NOT EXISTS reminders_status_idx         ON "{SCHEMA}".reminders (status);
`

  return sql.replace(/\{SCHEMA\}/g, schema)
}
