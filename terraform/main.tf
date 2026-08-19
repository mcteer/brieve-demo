############################################
# main.tf
# First-PR baseline: ties together provider,
# variables, and the minimal S3 resource stack.
# Intentionally minimal — additional AWS
# services (compute, networking, etc.) will be
# added in subsequent PRs as needs are clarified.
############################################

terraform {
  required_version = ">= 1.3.0"

  # Local backend for this initial slice. A remote
  # backend (e.g. S3 + DynamoDB) can be introduced
  # in a follow-up PR once shared-state needs are
  # clarified.
  backend "local" {
    path = "terraform.tfstate"
  }
}

# Local values shared across resources in this stack.
locals {
  name_prefix = "${var.project_name}-${var.environment}"

  common_tags = {
    Project     = var.project_name
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}
