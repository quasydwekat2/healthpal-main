import { db } from "./db";

export async function initSchema() {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // users
    await conn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id CHAR(36) PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        role ENUM('patient','doctor','donor','ngo','admin') NOT NULL DEFAULT 'patient',
        requested_role ENUM('doctor','donor','ngo','admin') NULL,
        requested_role_at TIMESTAMP NULL DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    const [reqRoleCol] = await conn.query(
      "SHOW COLUMNS FROM users LIKE 'requested_role'"
    );
    const reqRoleColArr = reqRoleCol as any[];
    if (!Array.isArray(reqRoleColArr) || reqRoleColArr.length === 0) {
      await conn.query(
        "ALTER TABLE users ADD COLUMN requested_role ENUM('doctor','donor','ngo','admin') NULL AFTER role"
      );
    } else {
      const col: any = reqRoleColArr[0];
      const typeStr: string = (col && col.Type) || "";
      if (!typeStr.includes("'admin'")) {
        await conn.query(
          "ALTER TABLE users MODIFY COLUMN requested_role ENUM('doctor','donor','ngo','admin') NULL"
        );
      }
    }
    const [reqRoleAtCol] = await conn.query(
      "SHOW COLUMNS FROM users LIKE 'requested_role_at'"
    );
    const reqRoleAtColArr = reqRoleAtCol as any[];
    if (!Array.isArray(reqRoleAtColArr) || reqRoleAtColArr.length === 0) {
      await conn.query(
        "ALTER TABLE users ADD COLUMN requested_role_at TIMESTAMP NULL DEFAULT NULL AFTER requested_role"
      );
    }

    const [isVerifiedCol] = await conn.query(
      "SHOW COLUMNS FROM users LIKE 'is_verified'"
    );
    const isVerifiedColArr = isVerifiedCol as any[];
    if (Array.isArray(isVerifiedColArr) && isVerifiedColArr.length > 0) {
      await conn.query("ALTER TABLE users DROP COLUMN is_verified");
    }

    // profiles
    await conn.query(`
      CREATE TABLE IF NOT EXISTS profiles (
        user_id CHAR(36) PRIMARY KEY,
        full_name VARCHAR(255) NOT NULL,
        phone VARCHAR(50) NULL,
        language VARCHAR(10) DEFAULT 'ar',
        specialization VARCHAR(255) NULL,
        bio TEXT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // appointments
    await conn.query(`
      CREATE TABLE IF NOT EXISTS appointments (
        id CHAR(36) PRIMARY KEY,
        patient_id CHAR(36) NOT NULL,
        doctor_id CHAR(36) NOT NULL,
        mode ENUM('video','audio','text') NOT NULL DEFAULT 'text',
        scheduled_at DATETIME NOT NULL,
        status ENUM('pending','confirmed','completed','cancelled','postponed') NOT NULL DEFAULT 'pending',
        notes TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (doctor_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    const [apptStatusCol] = await conn.query(
      "SHOW COLUMNS FROM appointments LIKE 'status'"
    );
    const apptStatusColArr = apptStatusCol as any[];
    if (Array.isArray(apptStatusColArr) && apptStatusColArr.length > 0) {
      const col: any = apptStatusColArr[0];
      const typeStr: string = (col && col.Type) || "";
      if (!typeStr.includes("'postponed'")) {
        await conn.query(
          "ALTER TABLE appointments MODIFY COLUMN status ENUM('pending','confirmed','completed','cancelled','postponed') NOT NULL DEFAULT 'pending'"
        );
      }
    }

    // messages (async chat)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS messages (
        id CHAR(36) PRIMARY KEY,
        conversation_id CHAR(36) NOT NULL,
        sender_id CHAR(36) NOT NULL,
        receiver_id CHAR(36) NOT NULL,
        body TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX (conversation_id),
        FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // sponsorship cases
    await conn.query(`
      CREATE TABLE IF NOT EXISTS sponsorship_cases (
        id CHAR(36) PRIMARY KEY,
        patient_id CHAR(36) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        goal_amount DECIMAL(12,2) NOT NULL,
        raised_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
        status ENUM('open','funded','closed') NOT NULL DEFAULT 'open',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // donations
    await conn.query(`
      CREATE TABLE IF NOT EXISTS donations (
        id CHAR(36) PRIMARY KEY,
        case_id CHAR(36) NOT NULL,
        donor_id CHAR(36) NULL,
        amount DECIMAL(12,2) NOT NULL,
        note VARCHAR(255) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (case_id) REFERENCES sponsorship_cases(id) ON DELETE CASCADE,
        FOREIGN KEY (donor_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // transparency docs
    await conn.query(`
      CREATE TABLE IF NOT EXISTS transparency_docs (
        id CHAR(36) PRIMARY KEY,
        case_id CHAR(36) NOT NULL,
        url VARCHAR(512) NOT NULL,
        kind ENUM('invoice','receipt','report') NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (case_id) REFERENCES sponsorship_cases(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // medication requests
    await conn.query(`
      CREATE TABLE IF NOT EXISTS med_requests (
        id CHAR(36) PRIMARY KEY,
        requester_id CHAR(36) NOT NULL,
        item_name VARCHAR(255) NOT NULL,
        quantity INT NOT NULL DEFAULT 1,
        urgency ENUM('low','medium','high') NOT NULL DEFAULT 'medium',
        status ENUM('open','matched','fulfilled','cancelled') NOT NULL DEFAULT 'open',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // inventory items (meds & equipment)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS inventory_items (
        id CHAR(36) PRIMARY KEY,
        owner_id CHAR(36) NULL,
        kind ENUM('medicine','equipment') NOT NULL,
        name VARCHAR(255) NOT NULL,
        details TEXT NULL,
        available TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // education guides
    await conn.query(`
      CREATE TABLE IF NOT EXISTS education_guides (
        id CHAR(36) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        language VARCHAR(10) DEFAULT 'ar',
        content TEXT NOT NULL,
        created_by CHAR(36) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // public alerts
    await conn.query(`
      CREATE TABLE IF NOT EXISTS alerts (
        id CHAR(36) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        body TEXT NOT NULL,
        severity ENUM('info','warning','critical') NOT NULL DEFAULT 'info',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // support groups
    await conn.query(`
      CREATE TABLE IF NOT EXISTS support_groups (
        id CHAR(36) PRIMARY KEY,
        topic VARCHAR(255) NOT NULL,
        description TEXT NULL,
        is_moderated TINYINT(1) NOT NULL DEFAULT 1,
        created_by CHAR(36) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS group_members (
        group_id CHAR(36) NOT NULL,
        user_id CHAR(36) NOT NULL,
        joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (group_id, user_id),
        FOREIGN KEY (group_id) REFERENCES support_groups(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // anonymous messages (store no user linkage)
    await conn.query(`
      CREATE TABLE IF NOT EXISTS anon_messages (
        id CHAR(36) PRIMARY KEY,
        group_id CHAR(36) NOT NULL,
        body TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (group_id) REFERENCES support_groups(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // NGOs and missions
    await conn.query(`
      CREATE TABLE IF NOT EXISTS ngo_partners (
        id CHAR(36) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        contact VARCHAR(255) NULL,
        website VARCHAR(255) NULL,
        verified TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS missions (
        id CHAR(36) PRIMARY KEY,
        ngo_id CHAR(36) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NULL,
        location VARCHAR(255) NULL,
        starts_at DATETIME NULL,
        ends_at DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (ngo_id) REFERENCES ngo_partners(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    console.error("Schema init failed", err);
    throw err;
  } finally {
    conn.release();
  }
}
