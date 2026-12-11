# Myapp

[![Status](https://img.shields.io/badge/status-in%20development-blue.svg)]()

**Myapp** is a modern billing application designed for small and medium-sized shops. It helps shop owners create invoices, manage customers and products, track payments, and understand sales performance from a clean, easy-to-use dashboard.

> This project is currently in development. The README describes the planned product and technical approach.

## Why Myapp

Manual billing is slow and often leads to calculation mistakes, lost records, and poor inventory visibility. Myapp aims to provide a reliable digital solution that lets shop owners:

- Create and share professional invoices
- Record cash, card, UPI, and bank payments
- Manage products, prices, stock, and categories
- Track customers and outstanding balances
- View daily, monthly, and yearly sales reports
- Access business data securely from any device

## Key Features

### Billing
- Fast item search and barcode-ready product entry
- Automatic tax and discount calculations
- Multiple payment methods
- Print-ready invoice layouts
- Invoice history and cancellation support

### Business Management
- Product and category management
- Customer profiles and purchase history
- Opening and low-stock alerts
- Sales, purchase, and payment records
- Role-based access for owners and employees

### Reporting
- Daily sales summary
- Best-selling products
- Revenue and tax reports
- Outstanding payment reports
- Exportable PDF and CSV reports

## Recommended Technology Stack

| Area | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Authentication | AWS Cognito or JWT |
| Payments | Razorpay or Stripe |
| Object Storage | Amazon S3 |
| Hosting | AWS Elastic Beanstalk or ECS |
| Infrastructure | Terraform |
| CI/CD | GitHub Actions |

The initial implementation will use a REST API. The architecture can be extended to microservices if business requirements grow.

## AWS Deployment Architecture

```text
Users
  |
  v
Amazon CloudFront
  |
  +--> Amazon S3 (React frontend)
  |
  v
Application Load Balancer
  |
  v
Amazon ECS / Elastic Beanstalk (Node.js API)
  |
  +--> Amazon RDS PostgreSQL
  +--> Amazon S3 (invoices and documents)
  +--> AWS Secrets Manager
  +--> Amazon CloudWatch
```

Production deployment will use HTTPS, environment-specific configuration, encrypted data storage, automated database backups, and least-privilege AWS IAM roles.

## Project Structure

```text
myapp/
|-- src/                # React dashboard UI prototype
|-- index.html          # Vite application entry point
|-- package.json        # Frontend dependencies and scripts
|-- create_myapp_presentation.py
|-- myapp_architecture.pptx
|-- backend/            # Planned Express API
|-- infrastructure/     # Planned Terraform AWS configuration
|-- database/           # Planned migrations and seed data
`-- README.md
```

## Getting Started

### Prerequisites

- Git
- Node.js 20 or later
- npm or pnpm
- Docker and Docker Compose
- PostgreSQL 15 or later
- An AWS account for cloud deployment

### Local Setup

```bash
git clone https://github.com/bipingupta051/mtb.git
cd mtb
```

The current frontend is a sample-data UI prototype. Backend APIs, persistent storage, and production authentication are not implemented yet.

## Run the UI prototype

The responsive React dashboard offers a Shopkeeper-only entry point: new users can register a shop profile, while returning users can choose sign in. Demo account details exist only in the current browser session; passwords are not stored or verified, and this is not production authentication.

```bash
npm install
npm run dev
```

Run `npm run build` to type-check and create a production build in `dist/`.

## Project Presentation

Generate the editable product and AWS architecture deck with Python:

```bash
python -m pip install -r requirements.txt
python create_myapp_presentation.py
```

This creates `myapp_architecture.pptx` in the project directory. The deck presents the AWS design as planned, not as a deployed architecture.

## Environment Variables

When the backend is implemented, its production configuration will include values such as:

```env
NODE_ENV=production
PORT=5000
DATABASE_URL=postgresql://<user>:<password>@<host>:5432/myapp
JWT_SECRET=<secure-random-secret>
AWS_REGION=<aws-region>
S3_BUCKET=<bucket-name>
PAYMENT_PROVIDER_KEY=<payment-key>
```

Never commit secrets or real credentials to Git.

## Development Roadmap

- [ ] Set up the monorepo and development environment
- [ ] Build the database schema
- [ ] Implement authentication and role management
- [ ] Create product, inventory, and customer modules
- [ ] Implement invoice generation and payment tracking
- [ ] Add reports and invoice exports
- [ ] Create automated tests
- [ ] Containerize the application
- [ ] Provision AWS infrastructure with Terraform
- [ ] Configure CI/CD and monitoring
- [ ] Launch the public MVP

## Security

- Passwords will be securely hashed
- API endpoints will use authenticated, role-based authorization
- All production traffic will use HTTPS
- AWS Secrets Manager or environment secrets will store sensitive values
- Input and file uploads will be validated
- Regular dependency updates and security checks will be part of the release process

## Contributing

1. Fork the repository.
2. Create a feature branch:
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. Commit your changes with a clear message.
4. Push the branch and open a pull request.

## License

License details will be finalized before the public release.
