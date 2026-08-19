############################################
# main.tf
#
# First-slice composition root for the brieve-demo
# infrastructure. This file intentionally stays thin:
# it wires together the core resources needed to support
# the demo app's primary storage need (an S3 bucket,
# defined in s3.tf) and acts as the single place future
# PRs will extend (compute, IAM, networking, etc.).
#
# Deferred on purpose for this slice:
#   - No multi-environment workspaces/backends
#   - No compute resources (ECS/Lambda/EC2)
#   - No networking (VPC/subnets/security groups)
#   - No IAM roles/policies beyond what S3 needs by default
############################################

locals {
  # Common name prefix used to tag/name resources consistently
  # across this and future files in the stack.
  name_prefix = "${var.app_name}-${var.environment}"

  common_tags = {
    Application = var.app_name
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}

# Core resources for this first slice live in s3.tf and
# consume the locals defined above. main.tf is the
# composition point; as follow-up PRs add compute or
# networking modules, they should be wired together here.
