```
ecommerce-api/
├── src/
│   ├── app.js                      # Express app: middlewares, routes, error handler
│   ├── server.js                   # Starts HTTP server, DB connection, graceful shutdown
│   │
│   ├── config/
│   │   ├── index.js                # Loads and validates env variables
│   │   ├── db.js                   # Database connection
│   │   ├── logger.js               # Winston / Pino setup
│   │   ├── cors.js
│   │   └── payment.js              # Razorpay / Stripe config
│   │
│   ├── modules/                    # One folder per feature (matches your API sections)
│   │   ├── auth/
│   │   │   ├── auth.routes.js
│   │   │   ├── auth.controller.js
│   │   │   ├── auth.service.js
│   │   │   └── auth.validation.js
│   │   ├── users/
│   │   │   ├── user.routes.js
│   │   │   ├── user.controller.js
│   │   │   ├── user.service.js
│   │   │   ├── user.model.js
│   │   │   └── user.validation.js
│   │   ├── addresses/
│   │   ├── products/               # includes variants and images
│   │   ├── categories/             # includes subcategories
│   │   ├── brands/
│   │   ├── cart/
│   │   ├── wishlist/
│   │   ├── orders/
│   │   ├── payments/
│   │   ├── inventory/
│   │   ├── reviews/
│   │   ├── coupons/
│   │   ├── shipping/
│   │   ├── returns/                # returns and refunds
│   │   ├── search/
│   │   ├── notifications/
│   │   ├── questions/
│   │   ├── sellers/
│   │   ├── admin/                  # dashboard and reports
│   │   └── webhooks/               # payment and shipping webhooks
│   │
│   ├── routes/
│   │   └── index.js                # Mounts every module router under /api/v1
│   │
│   ├── middlewares/
│   │   ├── authenticate.js         # Verifies JWT, attaches req.user
│   │   ├── authorize.js            # Role check: authorize('admin', 'seller')
│   │   ├── validate.js             # Runs Joi / Zod schemas
│   │   ├── errorHandler.js         # Central error responses
│   │   ├── notFound.js             # 404 handler
│   │   ├── rateLimiter.js
│   │   ├── idempotency.js          # Idempotency-Key for orders and payments
│   │   ├── upload.js               # Multer for product images
│   │   └── verifyWebhook.js        # Signature check for provider webhooks
│   │
│   ├── utils/
│   │   ├── ApiError.js             # Custom error class
│   │   ├── ApiResponse.js          # Consistent success format
│   │   ├── asyncHandler.js         # Wraps async controllers
│   │   ├── pagination.js
│   │   ├── slugify.js
│   │   ├── token.js                # JWT sign / verify helpers
│   │   └── constants.js            # Roles, order statuses, etc.
│   │
│   ├── services/                   # Shared integrations used by many modules
│   │   ├── email.service.js
│   │   ├── sms.service.js
│   │   ├── storage.service.js      # S3 / Cloudinary
│   │   └── payment-gateway.service.js
│   │
│   ├── jobs/                       # Background and scheduled tasks
│   │   ├── queue.js
│   │   ├── emailJob.js
│   │   ├── cancelUnpaidOrders.js
│   │   └── lowStockAlert.js
│   │
│   └── docs/
│       └── swagger.js              # OpenAPI setup
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── setup.js
│
├── scripts/
│   └── seed.js                     # Seed categories, admin user, sample products
│
├── migrations/                     # If using SQL (Sequelize / Knex / Prisma)
├── uploads/                        # Local uploads for development only (gitignored)
├── .env
├── .env.example
├── .gitignore
├── .eslintrc.json
├── .prettierrc
├── Dockerfile
├── docker-compose.yml
├── package.json
└── README.md
```
