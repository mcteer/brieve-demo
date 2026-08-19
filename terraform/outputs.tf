output "app_bucket_name" {
  description = "Name of the S3 bucket provisioned for the demo app's primary storage need."
  value       = aws_s3_bucket.app.bucket
}

output "app_bucket_arn" {
  description = "ARN of the S3 bucket provisioned for the demo app."
  value       = aws_s3_bucket.app.arn
}

output "aws_region" {
  description = "AWS region resources were provisioned in."
  value       = var.aws_region
}
