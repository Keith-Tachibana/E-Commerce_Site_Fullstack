require('dotenv/config');
const path = require('path');
const express = require('express');

const db = require('./database');
const ClientError = require('./client-error');
const staticMiddleware = require('./static-middleware');
const sessionMiddleware = require('./session-middleware');

const app = express();

app.use(staticMiddleware);
app.use(sessionMiddleware);

app.use(express.json());

app.get('/api/health-check', (req, res, next) => {
  db.query('select \'successfully connected\' as "message"')
    .then(result => res.json(result.rows[0]))
    .catch(err => next(err));
});

app.get('/api/products', (req, res, next) => {
  const sql = `
    SELECT "productId", "name", "price", "image", "shortDescription"
      FROM "products"
  ORDER BY "productId" ASC;
  `;
  db.query(sql)
    .then(result => {
      const products = result.rows;
      res.status(200).json(products);
    })
    .catch(err => next(err));
});

app.get('/api/products/:productId', (req, res, next) => {
  const { productId } = req.params;
  if ((!parseInt(productId, 10)) || (parseInt(productId, 10) < 1)) {
    throw new ClientError('The productId must be a positive integer.', 400);
  }
  const params = [productId];
  const sql = `
   SELECT *
    FROM "products"
    WHERE "productId" = $1;
  `;
  db.query(sql, params)
    .then(result => {
      const product = result.rows[0];
      if (!product) {
        next(new ClientError('Cannot find the product specified.', 404));
      } else {
        res.status(200).json(product);
      }
    })
    .catch(err => next(err));
});

app.get('/api/cart', (req, res, next) => {
  const sessionCartId = req.session.cartId;
  if (sessionCartId) {
    const sql = `
      SELECT "c"."cartItemId",
      "c"."quantity",
      "c"."price",
      "p"."productId",
      "p"."image",
      "p"."name",
      "p"."shortDescription"
        FROM "cartItems" AS "c"
        JOIN "products" AS "p" USING ("productId")
      WHERE "c"."cartId" = $1
      ORDER BY "c"."cartItemId" ASC;
    `;
    db.query(sql, [sessionCartId])
      .then(result => {
        res.status(200).json(result.rows);
      })
      .catch(err => next(err));
  } else {
    res.status(200).json([]);
  }
});

app.post('/api/cart', (req, res, next) => {
  const { productId } = req.body;
  const quantity = req.body.quantity === undefined ? 1 : Number(req.body.quantity);
  if ((!parseInt(productId, 10)) || (parseInt(productId, 10) < 1)) {
    throw new ClientError('The productId must be a positive integer.', 400);
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new ClientError('The quantity must be a positive integer.', 400);
  }
  const sql = `
    SELECT "price"
      FROM "products"
    WHERE "productId" = $1;
  `;
  db.query(sql, [productId])
    .then(result => {
      if (result.rows.length === 0) {
        throw new ClientError(`The product with productId ${productId} not found.`, 404);
      }
      if (req.session.cartId) {
        return {
          cartId: req.session.cartId,
          price: result.rows[0].price
        };
      }
      const cartIdSql = `
        INSERT INTO "carts" ("cartId", "createdAt")
        VALUES (default, default)
          RETURNING "cartId";
      `;
      return (
        db.query(cartIdSql)
          .then(cartResult => {
            return {
              cartId: cartResult.rows[0].cartId,
              price: result.rows[0].price
            };
          })
      );
    })
    .then(cartIdPrice => {
      req.session.cartId = cartIdPrice.cartId;
      const cartValues = [cartIdPrice.cartId, productId, cartIdPrice.price, quantity];
      // Adding a product that is already in the cart increases its quantity
      // instead of creating a second line for the same product.
      const cartIdSql = `
        WITH "updated" AS (
          UPDATE "cartItems"
             SET "quantity" = "quantity" + $4
           WHERE "cartId" = $1
             AND "productId" = $2
          RETURNING "cartItemId"
        ), "inserted" AS (
          INSERT INTO "cartItems" ("cartId", "productId", "price", "quantity")
          SELECT $1, $2, $3, $4
           WHERE NOT EXISTS (SELECT 1 FROM "updated")
          RETURNING "cartItemId"
        )
        SELECT "cartItemId" FROM "updated"
        UNION ALL
        SELECT "cartItemId" FROM "inserted";
      `;
      return (
        db.query(cartIdSql, cartValues)
      );
    })
    .then(cartItemId => {
      const cartItemSql = `
        SELECT "c"."cartItemId",
        "c"."quantity",
        "c"."price",
        "p"."productId",
        "p"."image",
        "p"."name",
        "p"."shortDescription"
          FROM "cartItems" AS "c"
          JOIN "products" AS "p" USING ("productId")
        WHERE "c"."cartItemId" = $1;
      `;
      return (
        db.query(cartItemSql, [cartItemId.rows[0].cartItemId])
          .then(joinResult => {
            res.status(201).json(joinResult.rows[0]);
          })
      );
    })
    .catch(err => next(err));
});

app.post('/api/orders', (req, res, next) => {
  const { cartId } = req.session;
  const { name, creditCard, shippingAddress } = req.body;
  if (!cartId) {
    throw new ClientError('There is no cartId on this session.', 400);
  } else if (!name || !creditCard || !shippingAddress) {
    throw new ClientError('Must include a name, credit card, AND shipping address.', 400);
  }
  const sql = `
    INSERT INTO "orders" ("cartId", "name", "creditCard", "shippingAddress")
    VALUES ($1, $2, $3, $4)
      RETURNING "orderId", "createdAt", "name", "creditCard", "shippingAddress";
  `;
  const values = [cartId, name, creditCard, shippingAddress];
  db.query(sql, values)
    .then(result => {
      delete req.session.cartId;
      res.status(201).json(result.rows[0]);
    })
    .catch(err => next(err));
});

app.delete('/api/cartItems/:cartItemId', (req, res, next) => {
  const { cartId } = req.session;
  if (!cartId) {
    throw new ClientError('There is no cartId on this session.', 400);
  }
  const { cartItemId } = req.params;
  if ((!parseInt(cartItemId, 10)) || (parseInt(cartItemId, 10) < 1)) {
    throw new ClientError('The cartItemId must be a positive integer.', 400);
  }
  const sql = `
    DELETE FROM "cartItems"
          WHERE "cartItemId" = $1
            AND "cartId" = $2
      RETURNING "cartItemId";
  `;
  db.query(sql, [cartItemId, cartId])
    .then(result => {
      if (result.rows.length === 0) {
        throw new ClientError(`The cart item with cartItemId ${cartItemId} not found.`, 404);
      } else {
        res.sendStatus(204);
      }
    })
    .catch(err => next(err));
});

app.patch('/api/cartItems/:cartItemId', (req, res, next) => {
  const { cartId } = req.session;
  if (!cartId) {
    throw new ClientError('There is no cartId on this session.', 400);
  }
  const { cartItemId } = req.params;
  if ((!parseInt(cartItemId, 10)) || (parseInt(cartItemId, 10) < 1)) {
    throw new ClientError('The cartItemId must be a positive integer.', 400);
  }
  const quantity = Number(req.body.quantity);
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new ClientError('The quantity must be a positive integer.', 400);
  }
  const sql = `
    UPDATE "cartItems"
       SET "quantity" = $1
     WHERE "cartItemId" = $2
       AND "cartId" = $3
    RETURNING "cartItemId", "quantity";
  `;
  db.query(sql, [quantity, cartItemId, cartId])
    .then(result => {
      if (result.rows.length === 0) {
        throw new ClientError(`The cart item with cartItemId ${cartItemId} not found.`, 404);
      }
      res.status(200).json(result.rows[0]);
    })
    .catch(err => next(err));
});

app.use('/api', (req, res, next) => {
  next(new ClientError(`cannot ${req.method} ${req.originalUrl}`, 404));
});

app.get('*', (req, res, next) => {
  if (!req.accepts('html')) return next();
  res.sendFile(path.join(__dirname, 'public/index.html'));
});

app.use((err, req, res, next) => {
  if (err instanceof ClientError) {
    res.status(err.status).json({ error: err.message });
  } else {
    console.error(err);
    res.status(500).json({
      error: 'an unexpected error occurred'
    });
  }
});

app.listen(process.env.PORT, () => {
  // eslint-disable-next-line no-console
  console.log('Listening on port', process.env.PORT);
});
