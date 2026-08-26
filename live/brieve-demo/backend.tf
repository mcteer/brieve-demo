terraform {
  backend "s3" {
    bucket         = "brieve-demo-terraform-state"
    key            = "live/brieve-demo/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "brieve-demo-terraform-locks"
    encrypt        = true
  }
}
