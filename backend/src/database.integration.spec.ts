
import 'dotenv/config';

import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const enabled = process.env.RUN_DB_INTEGRATION === '1';

describe.runIf(enabled)('PostgreSQL integration', () => {
  let client: Client;

  beforeAll(async () => {
    const url = process.env.TEST_DATABASE_URL;

    if (!url) {
      throw new Error('TEST_DATABASE_URL is required');
    }

    const parsed = new URL(url);

    if (decodeURIComponent(parsed.pathname.slice(1)) !== 'mila_global_test') {
      throw new Error('Refusing to use a non-test database');
    }

    client = new Client({ connectionString: url });
    await client.connect();

    const result = await client.query(
      'SELECT current_database() AS name',
    );

    if (result.rows[0].name !== 'mila_global_test') {
      throw new Error('Connected to the wrong database');
    }
  });

  afterAll(async () => {
    if (client) await client.end();
  });

  async function isolated(run: () => Promise<void>) {
    await client.query('BEGIN');

    try {
      await run();
    } finally {
      await client.query('ROLLBACK');
    }
  }

  it('enforces unique user emails', async () => {
    await isolated(async () => {
      const email = 'integration-user@example.test';

      await client.query(
        `INSERT INTO users (email, "passwordHash")
         VALUES ($1, $2)`,
        [email, 'test-hash'],
      );

      await expect(
        client.query(
          `INSERT INTO users (email, "passwordHash")
           VALUES ($1, $2)`,
          [email, 'another-hash'],
        ),
      ).rejects.toMatchObject({ code: '23505' });
    });
  });

  it('enforces unique product slugs per locale', async () => {
    await isolated(async () => {
      const product = await client.query(
        'INSERT INTO products DEFAULT VALUES RETURNING id',
      );

      const productId = product.rows[0].id;

      const insert = `
        INSERT INTO product_translations
          ("productId", locale, name, slug,
           "shortDescription", description)
        VALUES ($1, 'en', $2, $3, 'Short', 'Description')
      `;

      await client.query(insert, [
        productId,
        'Product A',
        'integration-slug',
      ]);

      await expect(
        client.query(insert, [
          productId,
          'Product B',
          'integration-slug',
        ]),
      ).rejects.toMatchObject({ code: '23505' });
    });
  });

  it('cascades product translation deletion', async () => {
    await isolated(async () => {
      const product = await client.query(
        'INSERT INTO products DEFAULT VALUES RETURNING id',
      );

      const productId = product.rows[0].id;

      await client.query(
        `INSERT INTO product_translations
          ("productId", locale, name, slug,
           "shortDescription", description)
         VALUES ($1, 'vi', 'Test', 'cascade-test',
                 'Short', 'Description')`,
        [productId],
      );

      await client.query(
        'DELETE FROM products WHERE id = $1',
        [productId],
      );

      const result = await client.query(
        `SELECT COUNT(*)::int AS count
         FROM product_translations
         WHERE "productId" = $1`,
        [productId],
      );

      expect(result.rows[0].count).toBe(0);
    });
  });

  it('sets lead productId to null when product is deleted', async () => {
    await isolated(async () => {
      const product = await client.query(
        'INSERT INTO products DEFAULT VALUES RETURNING id',
      );

      const productId = product.rows[0].id;

      const lead = await client.query(
        `INSERT INTO leads (name, email, message, "productId")
         VALUES ('Test', 'lead@example.test', 'Test message', $1)
         RETURNING id`,
        [productId],
      );

      await client.query(
        'DELETE FROM products WHERE id = $1',
        [productId],
      );

      const result = await client.query(
        'SELECT "productId" FROM leads WHERE id = $1',
        [lead.rows[0].id],
      );

      expect(result.rows[0].productId).toBeNull();
    });
  });

  it('rolls back changes after a database error', async () => {
    const product = await client.query(
      'SELECT COUNT(*)::int AS count FROM products',
    );

    const before = product.rows[0].count;

    await client.query('BEGIN');

    try {
      await client.query('INSERT INTO products DEFAULT VALUES');

      await expect(
        client.query(
          `INSERT INTO users (email, "passwordHash")
           VALUES (NULL, 'test')`,
        ),
      ).rejects.toMatchObject({ code: '23502' });
    } finally {
      await client.query('ROLLBACK');
    }

    const result = await client.query(
      'SELECT COUNT(*)::int AS count FROM products',
    );

    expect(result.rows[0].count).toBe(before);
  });
});
