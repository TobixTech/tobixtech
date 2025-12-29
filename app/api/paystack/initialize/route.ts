import { type NextRequest, NextResponse } from "next/server"

export async function POST(req: NextRequest) {
  const { courseTitle, price } = await req.json()

  const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY

  if (!PAYSTACK_SECRET_KEY) {
    return NextResponse.json({ error: "Paystack configuration missing" }, { status: 500 })
  }

  const priceInDollars = Number.parseFloat(price.replace("$", ""))
  const priceInKobo = Math.round(priceInDollars * 100 * 430) // Convert to NGN then kobo

  try {
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "student@example.com",
        amount: priceInKobo,
        currency: "NGN",
        metadata: {
          course: courseTitle,
        },
      }),
    })

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    return NextResponse.json({ error: "Failed to initialize payment" }, { status: 500 })
  }
}
