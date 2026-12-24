---
title: "OwnPreview #2: Wiring KEDA to scale from zero"
summary: Deploying preview apps on Kubernetes and wiring up KEDA HTTP Add-on to scale from zero.
date: 2026-12-18T00:00:00+05:30
tags: [Tech, Kubernetes, Preview, Platform Engineering, Project, K8s]
series: [Tech, OwnPreview, Kubernetes]
cover:
  image: images/cover.png
  alt: "OwnPreview #2 cover image"
  relative: true
---

Hi all, in the [last blog](/blog/ownpreview-1/), we were able to build and push an image to the registry. Since we already have an image now we can move on to deploy it.

## Request and scaling flow

```mermaid
flowchart LR
    Client["Client request"] --> Ingress["NGINX Ingress"]
    Ingress --> Proxy["KEDA HTTP interceptor proxy"]
    Proxy --> Route{"Host matches<br/>InterceptorRoute?"}
    Route -- No --> Unmatched["No matching route"]
    Route -- Yes --> Ready{"Application pods ready?"}
    Ready -- Yes --> Service["Kubernetes Service"]
    Service --> Pod["Application pod"]
    Ready -- No --> Hold["Interceptor holds request"]
    Hold --> Service

    Proxy -. "observed requests" .-> Scaler["KEDA HTTP external scaler"]
    Scaler -. "request-rate metric" .-> KEDA["KEDA ScaledObject / HPA"]
    KEDA -- "at or above target: scale up (max 2)" --> Deployment["Deployment"]
    Deployment --> Pod
    KEDA -- "no requests: wait 300s, then scale down to 0" --> Deployment
```

The interceptor proxy handles incoming traffic and observes requests for the external scaler. KEDA uses the route's request-rate metric to scale the Deployment; if its pods are at zero, the interceptor holds requests until a pod is ready, then sends them through the Service.

This is what the request flow would look like and how we scale things. Below I have talked about the plumbing and more details about the configuration.

## Setting up KEDA

```bash
kubectl create namespace keda

helm repo add kedacore https://kedacore.github.io/charts
helm repo update

helm upgrade --install keda kedacore/keda --namespace keda

helm upgrade --install http-add-on kedacore/keda-add-ons-http --namespace keda
```

Above commands will create _keda_ namespace and install _keda_ and _http-add-on_ using helm in it.

With OwnPreview I wanted to make it such that users should be able to setup their system with just one setup command (`ownpreview setup`) and it should setup keda. To make this possible I checked how [Helm (helm.sh/helm/v4)](https://github.com/helm/helm) is implemented and took parts which would help us to setup keda.

### Setting up Ingress

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: ownpreview-wildcard
  namespace: keda
spec:
  ingressClassName: nginx
  rules:
    - host: "*.test.local"
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: keda-add-ons-http-interceptor-proxy
                port:
                  number: 8080
```

Alongside KEDA setup we also setup an [Ingress](https://kubernetes.io/docs/concepts/services-networking/ingress/#what-is-ingress) to expose KEDA outside of the cluster.

In our configuration we are routing all the requests from `*.test.local` (if you're testing locally, you'll need to resolve this to your cluster using `/etc/hosts`, `dnsmasq`, or `nip.io`) to keda-add-ons-http-interceptor-proxy service (provided by KEDA's http-add-on).

Notice that this Ingress lives in the `keda` namespace even though our preview apps will live in `ownpreview`. In Kubernetes, an Ingress can only route to a Service in the same namespace—so putting one wildcard Ingress in `keda` lets us front `keda-add-ons-http-interceptor-proxy` once, and KEDA takes care of routing each request to the right preview Service in ownpreview.

> Refer to [ownpreview@/internal/k8s/keda.go](https://github.com/SirusCodes/ownpreview/blob/211c78449fec0226ad416e257b85cf32298283bf/internal/k8s/keda.go) for keda setup

## Deploying

We had found a way to build an image from our previous blog by sending a build to buildkit.

### Creating K8s Deployment

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: my-app-v1
  namespace: ownpreview
  labels:
    app: my-app-v1
spec:
  replicas: 0
  selector:
    matchLabels:
      app: my-app-v1
  template:
    metadata:
      labels:
        app: my-app-v1
    spec:
      imagePullSecrets:
        - name: registry-creds
      containers:
        - name: app
          image: <registry>/<image_name>:<version>
          ports:
            - containerPort: <app-port>
          readinessProbe:
            tcpSocket:
              port: <app-port>
            initialDelaySeconds: 1
            periodSeconds: 2
---
apiVersion: v1
kind: Service
metadata:
  name: my-app-v1
  namespace: ownpreview
  labels:
    app: my-app-v1
spec:
  selector:
    app: my-app-v1
  ports:
    - name: http
      port: 80
      targetPort: <app-port>
```

Next we would create a _deployment_ of our preview with **0 replicas** as we want the pod to start with 0 and then KEDA would manage the scaling. The _service_ expects HTTP requests on `port` 80 and sends it to the `targetPort` which is set by the application.

You'll also notice a fast `tcpSocket` `readinessProbe` (initialDelaySeconds: 1, periodSeconds: 2). This matters a lot for scale-from-zero: the KEDA interceptor holds the incoming HTTP request until Kubernetes marks the pod as Ready. Without a fast probe, traffic either gets forwarded before the app is listening or the user ends up waiting longer than necessary.

### Hooking up KEDA to our Deployment

```yaml
apiVersion: http.keda.sh/v1beta1
kind: InterceptorRoute
metadata:
  name: my-app-v1
  namespace: ownpreview
  labels:
    app: my-app-v1
spec:
  target:
    service: my-app-v1
    port: 80
  rules:
    - hosts:
        - my-app-v1.test.local
  scalingMetric:
    requestRate:
      targetValue: 100
      window: 1m
      granularity: 1s
---
apiVersion: keda.sh/v1alpha1
kind: ScaledObject
metadata:
  name: my-app-v1
  namespace: ownpreview
  labels:
    app: my-app-v1
spec:
  scaleTargetRef:
    name: my-app-v1
  minReplicaCount: 0
  maxReplicaCount: 2
  cooldownPeriod: 300
  triggers:
    - type: external
      metadata:
        scalerAddress: keda-add-ons-http-external-scaler.keda.svc.cluster.local:9090
        interceptorRoute: my-app-v1
```

We will first start with `InterceptorRoute` which will intercept the requests to our app host defined in `spec.rules.hosts`; we also define the scaling metrics here where we set how we want to scale it - `targetValue` sets the number of requests and `window` gives out a rolling average and `granularity` gives the bucket size in the window.

This means we will deploy another pod when we get `>= 100` requests per minute.

Next we setup `ScaledObject` which holds the configurations for scaling our deployment. `spec.scaleTargetRef.name` is how it matches the deployment name. It waits for `cooldownPeriod` before scaling down to zero; finally `triggers` decides if any scaling activity is needed.

> Refer to [ownpreview@/deploy/deploy.go](https://github.com/SirusCodes/ownpreview/blob/211c78449fec0226ad416e257b85cf32298283bf/deploy/deploy.go) for deploy

## What's next?

- Adding a good-to-have feature like showing a loading page until the Pod scales from zero and serves the request.
- Building a server so we can next integrate it with GitHub and other platforms.

I'm building in public; you can view my progress and star the repo at [SirusCodes/ownpreview](https://github.com/SirusCodes/ownpreview).
