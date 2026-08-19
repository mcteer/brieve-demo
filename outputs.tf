output "instance_id" {
  description = "ID of the EC2 instance running the application."
  value       = aws_instance.app.id
}

output "public_ip" {
  description = "Public IP address of the application instance."
  value       = aws_instance.app.public_ip
}

output "app_url" {
  description = "Convenience URL for reaching the application on its configured port."
  value       = "http://${aws_instance.app.public_ip}:${var.app_port}"
}

output "vpc_id" {
  description = "ID of the VPC created for the application."
  value       = aws_vpc.main.id
}

output "public_subnet_id" {
  description = "ID of the public subnet hosting the application instance."
  value       = aws_subnet.public.id
}

output "security_group_id" {
  description = "ID of the security group attached to the application instance."
  value       = aws_security_group.app.id
}

output "iam_role_name" {
  description = "Name of the IAM role attached to the application instance."
  value       = aws_iam_role.app_instance.name
}
