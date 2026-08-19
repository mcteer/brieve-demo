# Terraform - brieve-demo (first-slice infra)

This directory contains a **minimal, working AWS infrastructure baseline** for the
`brieve-demo` application. It intentionally provisions a single concrete resource
(the app's S3 bucket) rather than a full platform, so it can be reviewed and merged
quickly. Additional resources (compute, IAM roles, networking, multi-env support,
module composition, etc.) are expected to land in follow-up PRs once this baseline
is in place.

## What this provisions

- An S3 bucket for the demo app's primary storage need, with sane defaults:
 - Versioning enabled
 - Server-side encryption (AES256) enabled
 - Public access fully blocked
- Outputs exposing the bucket name, ARN, and the configured AWS region for use by
 downstream tooling or future Terraform slices.

## What this intentionally does NOT do (yet)

- No multi-environment layout (no `envs/dev`, `envs/prod`, workspaces, etc.) - a
 single flat configuration is used for now.
- No networking (VPC, subnets, security groups).
- No compute resources (ECS/EC2/Lambda) to run the app.
- No IAM roles/policies beyond what's implicitly needed for the bucket itself.
- No module sprawl - resources are defined directly in this directory to keep the
 first slice small and easy to review.

These are deliberate deferrals, not oversights. They'll be layered on in subsequent
PRs against this same `terraform/` directory as the app's real requirements become
clearer.

## Files

| File | Purpose |
|---|---|
| `provider.tf` | Pins the AWS provider version and region configuration. |
| `variables.tf` | Input variables: AWS region, application name, environment tag. |
| `main.tf` | Wires together core/shared resources and locals used across the slice. |
| `s3.tf` | The concrete S3 bucket resource (versioning, encryption, public access block). |
| `outputs.tf` | Exposes bucket name, ARN, and region for downstream use. |
| `README.md` | This file. |

## Prerequisites

- [Terraform](https://developer.hashicorp.com/terraform/downloads) >= 1.3
- AWS credentials available via one of the standard mechanisms (environment
 variables, `~/.aws/credentials` profile, SSO, or an assumed role) with
 permission to manage S3 buckets in the target account.

## Usage

From this directory (`terraform/`):

```bash
# Initialize providers/backend
terraform init

# Review the planned changes
terraform plan

# Apply the planned changes
terraform apply
```

You can override the default input variables either via a `terraform.tfvars` file
or `-var` flags, e.g.:

```bash
terraform plan \
 -var="aws_region=us-east-1" \
 -var="app_name=brieve-demo" \
 -var="environment=dev"
```

### Outputs

After a successful `apply`, run:

```bash
terraform output
```

to see the bucket name, bucket ARN, and region, which downstream tooling or later
Terraform slices can consume.

## Tearing down

```bash
terraform destroy
```

Note: because versioning is enabled on the bucket, you may need to empty all
object versions before `destroy` will succeed.

## Roadmap / follow-up PRs

Once this baseline is reviewed and merged, subsequent PRs can add, independently
and incrementally:

1. Compute resources to actually run the demo app (e.g., ECS Fargate service or
 Lambda function).
2. IAM roles/policies scoped to whatever compute is introduced.
3. Networking (VPC, subnets, security groups) if compute requires it.
4. Multi-environment support (workspaces or separate state per environment).
5. Extraction of repeated patterns into reusable modules, once there's enough
 resource variety to justify it.

Keeping this first PR narrow is intentional: it establishes a working, reviewable
foundation without speculative architecture.
