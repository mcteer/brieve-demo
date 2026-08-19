variable "aws_region" {
  description = "AWS region to deploy resources into."
  type        = string
  default     = "us-east-1"
}

variable "environment" {
  description = "Environment name used for tagging and naming (e.g. dev, staging, prod)."
  type        = string
  default     = "dev"
}

variable "app_name" {
  description = "Application name used as a prefix/tag for provisioned resources."
  type        = string
  default     = "brieve-demo"
}

variable "instance_type" {
  description = "EC2 instance type used to host the application."
  type        = string
  default     = "t3.micro"
}

variable "vpc_cidr" {
  description = "CIDR block for the VPC."
  type        = string
  default     = "10.0.0.0/16"
}

variable "public_subnet_cidr" {
  description = "CIDR block for the single public subnet."
  type        = string
  default     = "10.0.1.0/24"
}

variable "availability_zone" {
  description = "Single availability zone to deploy the subnet and instance into."
  type        = string
  default     = "us-east-1a"
}

variable "app_port" {
  description = "Port the application listens on, opened in the security group."
  type        = number
  default     = 3000
}

variable "key_name" {
  description = "Optional EC2 key pair name for SSH access. Leave null to skip SSH access."
  type        = string
  default     = null
}
