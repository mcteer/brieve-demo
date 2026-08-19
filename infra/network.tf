resource "docker_network" "brieve_demo_local" {
  name   = "brieve_demo_local"
  driver = "bridge"
}
