-- =============================================
-- NEXUS CHAT - Database Schema
-- File: init.sql
-- Chạy file này để khởi tạo database
-- =============================================

CREATE DATABASE IF NOT EXISTS nexus_chat
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE nexus_chat;

-- ---------------------------------------------
-- Bảng ROOMS: lưu thông tin các phòng chat
-- ---------------------------------------------
CREATE TABLE IF NOT EXISTS rooms (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL UNIQUE,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_room_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------
-- Bảng USERS: lưu user đang online trong phòng
-- (xóa khi disconnect)
-- ---------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  username    VARCHAR(50) NOT NULL,
  room_name   VARCHAR(100) NOT NULL,
  socket_id   VARCHAR(100) NOT NULL UNIQUE,
  joined_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_room (room_name),
  INDEX idx_username (username),
  UNIQUE KEY uniq_user_room (username, room_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------
-- Bảng MESSAGES: lưu toàn bộ lịch sử tin nhắn
-- ---------------------------------------------
CREATE TABLE IF NOT EXISTS messages (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  room_name   VARCHAR(100) NOT NULL,
  sender      VARCHAR(50) NOT NULL,
  content     TEXT,
  type        ENUM('text', 'image', 'file') DEFAULT 'text',
  file_url    VARCHAR(500) DEFAULT NULL,
  is_private  TINYINT(1) DEFAULT 0,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_room_messages (room_name),
  INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------
-- Seed data: 1 phòng mặc định + 5 tin nhắn mẫu
-- ---------------------------------------------
INSERT IGNORE INTO rooms (name) VALUES ('general');

INSERT INTO messages (room_name, sender, content, type) VALUES
  ('general', 'NexusBot', 'Welcome to Nexus Protocol. General channel initialized.', 'text'),
  ('general', 'NexusBot', 'This channel supports real-time messaging, file transmission, and AI assistance.', 'text'),
  ('general', 'NexusBot', 'Type @NexusBot [question] to invoke the AI assistant.', 'text'),
  ('general', 'NexusBot', 'Use /whisper [username] [message] for private communication.', 'text'),
  ('general', 'NexusBot', 'Drag and drop files directly into the chat to transmit them.', 'text');