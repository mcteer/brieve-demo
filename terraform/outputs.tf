output "s3_bucket_id" {
  description = "The name (ID) of the S3 bucket provisioned for brieve-demo."
  value       = aws_s3_bucket.this.id
}

output "s3_bucket_arn" {
  description = "The ARN of the S3 bucket provisioned for brieve-demo."
  value       = aws_s3_bucket.this.arn
}

output "s3_bucket_regional_domain_name" {
  description = "The regional domain name of the S3 bucket, useful for constructing URLs or integrating with other services (e.g., CloudFront) in later PRs."
  value       = aws_s3_bucket.this.bucket_regional_domain_name
}

output "aws_region" {
  description = "The AWS region resources were provisioned in."
  value       = var.aws_region
}
