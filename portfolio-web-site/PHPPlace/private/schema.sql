-- New, empty database only. Inspect any existing usered table before applying.
CREATE TABLE usered (
    ID INT UNSIGNED PRIMARY KEY,
    NAME VARCHAR(100) NOT NULL UNIQUE,
    PASSWORD VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE cv_sessions (
    digest CHAR(64) CHARACTER SET ascii PRIMARY KEY,
    expires BIGINT NOT NULL,
    INDEX (expires)
) ENGINE=InnoDB;
CREATE TABLE cv_login_gate (
    id TINYINT PRIMARY KEY,
    since_epoch BIGINT NOT NULL,
    attempts INT NOT NULL
) ENGINE=InnoDB;
INSERT INTO cv_login_gate VALUES (1, 0, 0);