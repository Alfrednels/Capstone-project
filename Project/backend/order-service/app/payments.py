import os
SANDBOX = os.getenv("SANDBOX","true").lower() == "true"
PROVIDER = os.getenv("PAYMENT_PROVIDER","stripe")

def pay(amount: float, user_id: int):
    if SANDBOX:
        return {"success": True, "payment_id": f"SANDBOX_{user_id}_{int(amount*100)}"}
    if PROVIDER == "stripe":
        import stripe
        stripe.api_key = os.getenv("STRIPE_SECRET")
        pi = stripe.PaymentIntent.create(amount=int(amount*100), currency="inr", payment_method_types=["card"])
        return {"success": True, "payment_id": pi.id}
    elif PROVIDER == "razorpay":
        import razorpay
        client = razorpay.Client(auth=(os.getenv("RAZORPAY_KEY_ID"), os.getenv("RAZORPAY_KEY_SECRET")))
        order = client.order.create({"amount": int(amount*100), "currency":"INR", "payment_capture": 1})
        return {"success": True, "payment_id": order["id"]}
    return {"success": False}
