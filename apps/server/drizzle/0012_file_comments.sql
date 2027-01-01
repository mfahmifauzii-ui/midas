CREATE TABLE IF NOT EXISTS "file_comments" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "file_id" text NOT NULL REFERENCES "design_files"("id") ON DELETE cascade,
    "page_id" text NOT NULL,
    "node_id" text,
    "x" integer DEFAULT 0 NOT NULL,
    "y" integer DEFAULT 0 NOT NULL,
    "w" integer DEFAULT 0 NOT NULL,
    "h" integer DEFAULT 0 NOT NULL,
    "num" integer DEFAULT 1 NOT NULL,
    "author_name" text NOT NULL,
    "author_id" uuid REFERENCES "users"("id") ON DELETE set null,
    "is_agent" boolean DEFAULT false NOT NULL,
    "body" text NOT NULL,
    "replies" jsonb DEFAULT '[]'::jsonb NOT NULL,
    "resolved" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "file_comments_file_idx" ON "file_comments" ("file_id", "page_id");
