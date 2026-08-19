# Terraform Infrastructure for brieve-demo

This directory contains a first-pass Terraform configuration for provisioning AWS
infrastructure for the [brieve-demo](https://github.com/mcteer/brieve-demo) application.

## Scope of this slice

This is an initial baseline PR. It establishes:

- Provider and backend configuration (`provider.tf`)
- Core input variables (`variables.tf`)
- A minimal S3-based resource stack (`s3.tf`), assumed as the primary storage need
  based on the repository README
- Root module wiring (`main.tf`)
- Output values for downstream consumption (`outputs.tf`)

### Explicitly out of scope (for now)

- Compute resources (EC2, ECS, Lambda, etc.)
- Networking (VPC, subnets, security groups)
- Secrets management (Secrets Manager, SSM Parameter Store)
- `.env` / `.env.example` templates
- Multi-service infrastructure sprawl

These will be added in subsequent PRs once the application's actual infrastructure
requirements are clarified beyond what the README currently documents.

## Files

| File | Purpose |
|------|---------|
| `provider.tf` | AWS provider and Terraform backend configuration |
| `variables.tf` | Input variables (region, environment, naming, etc.) |
| `s3.tf` | S3 bucket resource(s) for application storage needs |
| `main.tf` | Root module composition |
| `outputs.tf` | Exported values (e.g., bucket name/ARN) |

## Usage

```bash
cd terraform
terraform init
terraform plan -var="environment=dev"
terraform apply -var="environment=dev"
```

### Prerequisites

- Terraform >= 1.0
- AWS credentials configured (via environment variables, shared credentials file,
  or an assumed IAM role)
- Sufficient AWS permissions to create S3 buckets and related resources

## Variables

See `variables.tf` for the full list of inputs. At minimum you should set:

- `aws_region` — the AWS region to deploy into
- `environment` — a short name (e.g., `dev`, `staging`, `prod`) used for resource naming/tagging

## Outputs

See `outputs.tf` for exported values, such as the provisioned S3 bucket name and ARN,
which downstream automation or application configuration can consume.

## Next steps

Future PRs are expected to extend this baseline with additional AWS services
(compute, networking, secrets management) as the application's real infrastructure
requirements become clearer. Contributions should follow the same pattern of
small, reviewable, incremental slices rather than a single large infrastructure
drop.
