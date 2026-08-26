# No concrete AWS resources are authored yet.
#
# Research has confirmed only the repository's README.md so far; the app's
# actual runtime shape (static site, container service, serverless function,
# database, etc.) has not been identified from the app code (Dockerfile,
# package manifests, CI config). Authoring compute/storage resources here
# without that confirmation would risk inventing an architecture the app
# does not use.
#
# This file intentionally contains no resource or module blocks. Once
# Research confirms the concrete AWS service the app needs, the resource or
# module block(s) belong here, in dependency order, with data sources for
# any leased secrets the app reads preceding the resources that depend on
# them.
