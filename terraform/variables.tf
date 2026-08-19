variable "aws_region" {
  description = "AWS region to deploy resources into."
  type        = string
  default     = "us-east-1"
}

variable "app_name" {
  description = "Short name for the application, used to name/tag resources."
  type        = string
  default     = "brieve-demo"
}

variable "environment" {
  description = "Deployment environment tag (e.g. dev, staging, prod). This slice targets a single environment."
  type        = string
  default     = "dev"
}

variable "tags" {
  description = "Common tags applied to all resources."
  type        = map(string)
  default     = {}
}
