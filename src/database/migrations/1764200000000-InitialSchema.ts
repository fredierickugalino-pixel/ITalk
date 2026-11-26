import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1764200000000 implements MigrationInterface {
  name = 'InitialSchema1764200000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE users (
      user_id char(36) NOT NULL, username varchar(50) NOT NULL, firstname varchar(100) NOT NULL,
      lastname varchar(100) NOT NULL, email varchar(255) NOT NULL, password varchar(255) NOT NULL,
      profile_picture varchar(500) NULL, account_status enum('active','blocked','inactive') NOT NULL DEFAULT 'active',
      last_seen datetime NULL, created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE INDEX uq_users_username (username), UNIQUE INDEX uq_users_email (email), PRIMARY KEY (user_id)
    ) ENGINE=InnoDB`);
    await queryRunner.query(`CREATE TABLE conversations (
      conversation_id int unsigned NOT NULL AUTO_INCREMENT, conversation_type enum('private','group') NOT NULL,
      conversation_name varchar(150) NULL, created_by char(36) NOT NULL, created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX ix_conversations_type (conversation_type), PRIMARY KEY (conversation_id),
      CONSTRAINT fk_conversations_creator FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE RESTRICT
    ) ENGINE=InnoDB`);
    await queryRunner.query(`CREATE TABLE conversation_members (
      member_id int unsigned NOT NULL AUTO_INCREMENT, conversation_id int unsigned NOT NULL, user_id char(36) NOT NULL,
      joined_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE INDEX uq_conversation_members_pair (conversation_id,user_id),
      INDEX ix_conversation_members_user (user_id), PRIMARY KEY (member_id),
      CONSTRAINT fk_members_conversation FOREIGN KEY (conversation_id) REFERENCES conversations(conversation_id) ON DELETE CASCADE,
      CONSTRAINT fk_members_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    ) ENGINE=InnoDB`);
    await queryRunner.query(`CREATE TABLE messages (
      message_id int unsigned NOT NULL AUTO_INCREMENT, conversation_id int unsigned NOT NULL, sender_id char(36) NOT NULL,
      message_content text NOT NULL, message_type enum('text','image','file') NOT NULL DEFAULT 'text',
      sent_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP, edited_at datetime NULL, is_deleted tinyint NOT NULL DEFAULT 0,
      INDEX ix_messages_conversation_sent (conversation_id,sent_at), PRIMARY KEY (message_id),
      CONSTRAINT fk_messages_conversation FOREIGN KEY (conversation_id) REFERENCES conversations(conversation_id) ON DELETE CASCADE,
      CONSTRAINT fk_messages_sender FOREIGN KEY (sender_id) REFERENCES users(user_id) ON DELETE RESTRICT
    ) ENGINE=InnoDB`);
    await queryRunner.query(`CREATE TABLE message_attachments (
      attachment_id int unsigned NOT NULL AUTO_INCREMENT, message_id int unsigned NOT NULL, file_name varchar(255) NOT NULL,
      file_path varchar(1000) NOT NULL, mime_type varchar(150) NOT NULL, file_size int unsigned NOT NULL,
      uploaded_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (attachment_id),
      CONSTRAINT fk_attachments_message FOREIGN KEY (message_id) REFERENCES messages(message_id) ON DELETE CASCADE
    ) ENGINE=InnoDB`);
    await queryRunner.query(`CREATE TABLE message_status (
      status_id int unsigned NOT NULL AUTO_INCREMENT, message_id int unsigned NOT NULL, user_id char(36) NOT NULL,
      status enum('sent','delivered','read') NOT NULL DEFAULT 'sent', updated_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE INDEX uq_message_status_recipient (message_id,user_id), INDEX ix_message_status_user (user_id), PRIMARY KEY (status_id),
      CONSTRAINT fk_status_message FOREIGN KEY (message_id) REFERENCES messages(message_id) ON DELETE CASCADE,
      CONSTRAINT fk_status_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    ) ENGINE=InnoDB`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE message_status');
    await queryRunner.query('DROP TABLE message_attachments');
    await queryRunner.query('DROP TABLE messages');
    await queryRunner.query('DROP TABLE conversation_members');
    await queryRunner.query('DROP TABLE conversations');
    await queryRunner.query('DROP TABLE users');
  }
}
