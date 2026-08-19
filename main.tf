# Core compute for brieve-demo: a single EC2 instance running the
# application, matched to the minimal single-AZ networking slice.
# No autoscaling, load balancer, or multi-instance setup in this PR.

data "aws_ami" "amazon_linux" {
  most_recent = true
  owners      = ["amazon"]

  filter {
    name   = "name"
    values = ["al2023-ami-*-x86_64"]
  }

  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
}

data "aws_iam_policy_document" "instance_assume_role" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["ec2.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "app_instance" {
  name               = "${var.app_name}-${var.environment}-instance-role"
  assume_role_policy = data.aws_iam_policy_document.instance_assume_role.json
}

# Minimal managed policy granting SSM access for troubleshooting the
# instance without needing SSH/key pairs by default.
resource "aws_iam_role_policy_attachment" "ssm_managed_instance_core" {
  role       = aws_iam_role.app_instance.name
  policy_arn = "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
}

resource "aws_iam_instance_profile" "app_instance" {
  name = "${var.app_name}-${var.environment}-instance-profile"
  role = aws_iam_role.app_instance.name
}

resource "aws_instance" "app" {
  ami                    = data.aws_ami.amazon_linux.id
  instance_type          = var.instance_type
  subnet_id              = aws_subnet.public.id
  vpc_security_group_ids = [aws_security_group.app.id]
  iam_instance_profile   = aws_iam_instance_profile.app_instance.name
  key_name               = var.key_name

  associate_public_ip_address = true

  tags = {
    Name = "${var.app_name}-${var.environment}-app"
  }
}
