terraform {
  required_version = ">= 1.3.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  # Backend configuration is left as local state for this first-PR slice.
  # A future PR can migrate this to an S3 + DynamoDB remote backend once
  # team conventions (bucket naming, locking table, workspace strategy)
  # are settled.
  #
  # backend "s3" {
  #   bucket         = "brieve-demo-terraform-state"
  #   key            = "brieve-demo/terraform.tfstate"
  #   region         = "us-east-1"
  #   dynamodb_table = "brieve-demo-terraform-locks"
  #   encrypt        = true
  # }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = var.project_name
      Environment = var.environment
      ManagedBy   = "terraform"
    }
  }
}
