variable "aws_region" {
  type        = string
  description = "AWS region to deploy the brieve-demo stack into."
  default     = "us-east-1"
}

variable "environment" {
  type        = string
  description = "Deployment environment name for this stack instance (e.g. dev, staging, prod)."
}

variable "tags" {
  type        = map(string)
  description = "Additional resource tags to merge with the default tags applied to every resource."
  default     = {}
}
