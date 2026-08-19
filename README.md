# brieve-demo Terraform (First-PR Infra Slice)

This directory provisions a minimal, single-AZ AWS environment sufficient to
run the `brieve-demo` application on a single EC2 instance. It intentionally
stops short of a full platform build-out (no autoscaling, no load balancer,
no multi-AZ networking, no CI/CD, no remote state backend). Those are left
for follow-up PRs once this scaffold is reviewed and merged.

## What this provisions

- **Networking** (`networking.tf`): one VPC, one public subnet in a single
  availability zone, an internet gateway, a public route table, and a
  security group allowing inbound traffic on the app port (and optionally
  SSH if a key pair is supplied).
- **Compute** (`main.tf`): a single EC2 instance running Amazon Linux 2023,
  with an IAM role/instance profile attached (granting SSM Session Manager
  access for troubleshooting without requiring SSH).
- **Outputs** (`outputs.tf`): the instance ID, public IP, a convenience app
  URL, VPC/subnet/security group IDs, and the IAM role name — enough to
  verify the deployment and wire up follow-up work.

## Prerequisites

- [Terraform](https://developer.hashicorp.com/terraform/downloads) >= 1.3.0
- An AWS account and credentials available via the standard AWS credential
  chain (e.g. `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY` environment
  variables, a shared `~/.aws/credentials` profile via `AWS_PROFILE`, or an
  assumed role). **No credentials or secrets are defined or committed in
  this configuration.**

## Usage

```bash
# Initialize providers/modules
terraform init

# Review the planned changes
terraform plan

# Apply the changes
terraform apply
```

When you're done, tear the environment down with:

```bash
terraform destroy
```

## Input variables

All variables have sensible defaults for a quick first deploy, but can be
overridden via `-var`, a `*.tfvars` file, or environment variables
(`TF_VAR_<name>`).

| Variable              | Description                                                        | Default              |
|------------------------|---------------------------------------------------------------------|-----------------------|
| `aws_region`           | AWS region to deploy into                                            | `us-east-1`           |
| `environment`          | Environment name, used for tagging/naming                           | `dev`                 |
| `app_name`             | Application name, used as a prefix/tag for resources                 | `brieve-demo`         |
| `instance_type`        | EC2 instance type for the app instance                               | `t3.micro`            |
| `vpc_cidr`             | CIDR block for the VPC                                               | `10.0.0.0/16`         |
| `public_subnet_cidr`   | CIDR block for the single public subnet                              | `10.0.1.0/24`         |
| `availability_zone`    | Single AZ to deploy the subnet and instance into                     | `us-east-1a`          |
| `app_port`             | Port the application listens on (opened in the security group)       | `3000`                |
| `key_name`             | Optional EC2 key pair name for SSH access; leave unset to skip SSH   | `null`                |

Example overriding a couple of values:

```bash
terraform apply \
  -var="aws_region=us-west-2" \
  -var="availability_zone=us-west-2a" \
  -var="environment=staging"
```

## Verifying the deployment

After `terraform apply` completes, use the outputs to confirm the instance
is reachable:

```bash
terraform output app_url
terraform output public_ip
terraform output instance_id
```

Visit the `app_url` output in a browser or via `curl` to confirm the app on
`brieve-demo`'s configured port (default `3000`, see the `app_port`
variable) is responding. If the app isn't reachable, you can also connect
via AWS Systems Manager Session Manager using the `instance_id` output,
since the instance role is granted `AmazonSSMManagedInstanceCore`.

## Notes and deferred work

This is deliberately a first-PR scaffold, not a production-ready platform.
The following are explicitly **out of scope** here and left for follow-up
work:

- Multi-AZ / highly-available networking
- Autoscaling group or containerized (ECS/Fargate) deployment
- Load balancer / TLS termination
- Remote Terraform state backend and state locking
- Multiple environments (e.g. separate `dev`/`staging`/`prod` state)
- CI/CD pipeline integration for plan/apply
- Additional reusable modules

Please review this slice as a self-contained, runnable unit; subsequent PRs
will build on it incrementally.
