const tableQueries = {

    recipe: `
        CREATE TABLE IF NOT EXISTS recipe (
            id INT AUTO_INCREMENT PRIMARY KEY,
            part_name VARCHAR(255) NOT NULL UNIQUE,
            guide_distance INT NOT NULL,
            arm_position INT NOT NULL,
            pitch_distance INT NOT NULL,
            defects JSON,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB
        DEFAULT CHARSET=utf8mb4
        COLLATE=utf8mb4_0900_ai_ci;
    `,

    detections: `
        CREATE TABLE IF NOT EXISTS detections (
            inspection_id VARCHAR(255) NOT NULL,
            variant_id VARCHAR(255) NOT NULL,

            datetime DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            shift INT NOT NULL,

            hole INT DEFAULT 0,
            nut INT DEFAULT 0,
            weld_spot INT DEFAULT 0,
            stud INT DEFAULT 0,
            nut_backside INT DEFAULT 0,
            stud_backside INT DEFAULT 0,
            c_shape INT DEFAULT 0,

            dent INT DEFAULT 0,
            scratch INT DEFAULT 0,
            discoloration INT DEFAULT 0,
            crack INT DEFAULT 0,
            deformation INT DEFAULT 0,
            misalignment INT DEFAULT 0,
            contamination INT DEFAULT 0,
            lr_marking INT DEFAULT 0,
            burr INT DEFAULT 0,
            rust INT DEFAULT 0,
            coating_plating INT DEFAULT 0,
            coating_black INT DEFAULT 0,
            tack_welding INT DEFAULT 0,
            other INT DEFAULT 0,

            total_parts INT DEFAULT 0,
            total_hole INT DEFAULT 0,
            total_nut INT DEFAULT 0,
            total_weld_spot INT DEFAULT 0,
            total_stud INT DEFAULT 0,
            total_nut_backside INT DEFAULT 0,
            total_stud_backside INT DEFAULT 0,
            total_c_shape INT DEFAULT 0,
            bounding_boxes JSON DEFAULT NULL,
            position_check JSON DEFAULT NULL,
            result INT NOT NULL,
            user VARCHAR(255) NOT NULL,

            created_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP,

            PRIMARY KEY (inspection_id)
        ) ENGINE=InnoDB
        DEFAULT CHARSET=utf8mb4
        COLLATE=utf8mb4_0900_ai_ci;
    `,

    camera_1: `
        CREATE TABLE IF NOT EXISTS camera_1 (
            part_id VARCHAR(255) NOT NULL,
            class VARCHAR(255) NOT NULL,
            location VARCHAR(255) NOT NULL,
            tolerance INT DEFAULT 0,
            created_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `,

    camera_2: `
        CREATE TABLE IF NOT EXISTS camera_2 (
            part_id VARCHAR(255) NOT NULL,
            class VARCHAR(255) NOT NULL,
            location VARCHAR(255) NOT NULL,
            tolerance INT DEFAULT 0,
            created_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `,

    camera_3: `
        CREATE TABLE IF NOT EXISTS camera_3 (
            part_id VARCHAR(255) NOT NULL,
            class VARCHAR(255) NOT NULL,
            location VARCHAR(255) NOT NULL,
            tolerance INT DEFAULT 0,
            created_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `,

    camera_4: `
        CREATE TABLE IF NOT EXISTS camera_4 (
            part_id VARCHAR(255) NOT NULL,
            class VARCHAR(255) NOT NULL,
            location VARCHAR(255) NOT NULL,
            tolerance INT DEFAULT 0,
            created_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `,

    camera_5: `
        CREATE TABLE IF NOT EXISTS camera_5 (
            part_id VARCHAR(255) NOT NULL,
            class VARCHAR(255) NOT NULL,
            location VARCHAR(255) NOT NULL,
            tolerance INT DEFAULT 0,
            created_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `,

    camera_6: `
        CREATE TABLE IF NOT EXISTS camera_6 (
            part_id VARCHAR(255) NOT NULL,
            class VARCHAR(255) NOT NULL,
            location VARCHAR(255) NOT NULL,
            tolerance INT DEFAULT 0,
            created_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `,

    camera_7: `
        CREATE TABLE IF NOT EXISTS camera_7 (
            part_id VARCHAR(255) NOT NULL,
            class VARCHAR(255) NOT NULL,
            location VARCHAR(255) NOT NULL,
            tolerance INT DEFAULT 0,
            created_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `,

    camera_8: `
        CREATE TABLE IF NOT EXISTS camera_8 (
            part_id VARCHAR(255) NOT NULL,
            class VARCHAR(255) NOT NULL,
            location VARCHAR(255) NOT NULL,
            tolerance INT DEFAULT 0,
            created_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `,

    camera_9: `
        CREATE TABLE IF NOT EXISTS camera_9 (
            part_id VARCHAR(255) NOT NULL,
            class VARCHAR(255) NOT NULL,
            location VARCHAR(255) NOT NULL,
            tolerance INT DEFAULT 0,
            created_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `,

    shift_timings: `
        CREATE TABLE IF NOT EXISTS shift_timings (
            id INT PRIMARY KEY AUTO_INCREMENT,
            from_time TIME NOT NULL,
            to_time TIME NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `,

    camera_list: `
        CREATE TABLE IF NOT EXISTS camera_list (
            camera_id INT AUTO_INCREMENT PRIMARY KEY,
            camera_name VARCHAR(255) NOT NULL UNIQUE,
            created_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_on DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `,

    user_credentials: `
        CREATE TABLE IF NOT EXISTS user_credentials (
            id INT PRIMARY KEY AUTO_INCREMENT,
            firstname VARCHAR(255) NOT NULL,
            lastname VARCHAR(255) NOT NULL,
            access VARCHAR(255) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `,
    fault_records: `
        CREATE TABLE IF NOT EXISTS fault_records (
            fault_id               INT AUTO_INCREMENT PRIMARY KEY,
            fault_name             VARCHAR(255) NOT NULL,
            datetime               DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            description            JSON,
            occured_time           DATETIME,
            reset_time             DATETIME,
            created_on             DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_on             DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `,

    activity_logs: `
        CREATE TABLE IF NOT EXISTS activity_logs (
        log_id              INT PRIMARY KEY AUTO_INCREMENT,
        datetime            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        activity_type       VARCHAR(255) NOT NULL,
        description         VARCHAR(255) NOT NULL,
        action              VARCHAR(255) NOT NULL,
        user                VARCHAR(255) NOT NULL,
        created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `,

};

module.exports = { tableQueries };