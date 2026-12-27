---
title: "Kubernetes on bare metal"
kind: job
order: 2
company: "Fidenz Technologies"
role: "Sole engineer"
summary: "A highly available production cluster on a small number of on-premises servers, set up by one person from the bare machines upward."
result: "A production cluster that scales to five nodes and survives a failed part"
tools: ["Kubernetes", "MAAS", "Juju", "Cilium", "MetalLB", "Ceph"]
links: []
page: true
seoTitle: "Production Kubernetes on bare metal"
description: "How I set up a highly available production Kubernetes cluster alone, on a few on-premises servers, and which tool takes over each job a cloud would do."
---

## A cluster without a cloud under it

Kubernetes keeps programs running across several machines. It expects the machines, the network, the storage and the public addresses to be there already. A cloud provider delivers all of that with the cluster. On premises, somebody has to build it.

At Fidenz I did that alone, for a production cluster on very little hardware.

## One tool for each job the cloud would do

- **Machines:** MAAS starts a bare server over the network and installs its operating system.
- **Deployment:** Juju puts the cluster on those servers.
- **Network:** Cilium connects the services. It uses eBPF, small programs that run inside the Linux kernel.
- **Addresses:** Kubernetes comes without a load balancer for bare servers, so a service would wait for its outside address forever. MetalLB fills that gap.
- **Storage:** three Ceph clusters. Ceph joins the disks of several machines into one store.

## Small, and still built for failures

The cluster is highly available, which means that it keeps running when a part of it fails. It adds nodes on its own when the load grows, up to five, and its security settings are hardened.
