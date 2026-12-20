def subscription_keys(device):
    # Keep local preferences out of the Web Push keys.
    return {k: v for k, v in device.keys.items() if k in ("auth", "p256dh")}
