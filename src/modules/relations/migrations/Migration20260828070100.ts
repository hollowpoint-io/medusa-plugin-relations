import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration20260828070100 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      'create table if not exists "product_relation" ("id" text not null, "source_product_id" text not null, "target_product_id" text not null, "relation_type" text check ("relation_type" in (\'complementary\', \'cross_sell\', \'related\', \'banned\', \'newer_version\')) not null, "position" integer not null default 0, "source" text check ("source" in (\'import\', \'manual\')) not null default \'manual\', "metadata" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "product_relation_pkey" primary key ("id"));',
    )
    this.addSql(
      'create unique index if not exists "IDX_product_relation_source_product_id_target_product_id_relation_type_unique" on "product_relation" ("source_product_id", "target_product_id", "relation_type") where "deleted_at" is null;',
    )
    this.addSql(
      'create index if not exists "IDX_product_relation_source_product_id" on "product_relation" ("source_product_id") where "deleted_at" is null;',
    )
    this.addSql(
      'create index if not exists "IDX_product_relation_target_product_id" on "product_relation" ("target_product_id") where "deleted_at" is null;',
    )
    this.addSql(
      'create index if not exists "IDX_product_relation_deleted_at" on "product_relation" ("deleted_at") where "deleted_at" is null;',
    )
  }

  override async down(): Promise<void> {
    this.addSql('drop table if exists "product_relation" cascade;')
  }
}
