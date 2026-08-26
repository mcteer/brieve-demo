provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      project     = "brieve-demo"
      environment = var.environment
      managed_by  = "terraform"
    }
  }
}
