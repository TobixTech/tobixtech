"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ChevronDown, CreditCard, MessageCircle, CheckCircle2 } from "lucide-react"

declare global {
  interface Window {
    PaystackPop?: {
      setup: (config: {
        key: string
        email: string
        amount: number
        currency: string
        ref: string
        callback: (response: { reference: string }) => void
        onClose: () => void
      }) => {
        openIframe: () => void
      }
    }
  }
}

interface PaystackPaymentProps {
  courseTitle: string
  amount: number
  variant?: "default" | "outline" | "ghost"
  size?: "default" | "sm" | "lg"
  className?: string
}

export function PaystackPayment({
  courseTitle,
  amount,
  variant = "default",
  size = "default",
  className = "",
}: PaystackPaymentProps) {
  const [showSuccess, setShowSuccess] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  const handlePayment = () => {
    setIsProcessing(true)

    // Check if PaystackPop is loaded
    if (!window.PaystackPop) {
      alert("Payment system is loading. Please try again in a moment.")
      setIsProcessing(false)
      return
    }

    const email = prompt("Please enter your email address:")
    if (!email) {
      setIsProcessing(false)
      return
    }

    const handler = window.PaystackPop.setup({
      key: "pk_test_your_test_key_here", // Replace with your Paystack test public key
      email: email,
      amount: amount * 100, // Paystack expects amount in kobo (lowest currency unit)
      currency: "NGN",
      ref: "TOBIX_" + Math.floor(Math.random() * 1000000000 + 1),
      callback: (response) => {
        setIsProcessing(false)
        setShowSuccess(true)
      },
      onClose: () => {
        setIsProcessing(false)
      },
    })

    handler.openIframe()
  }

  const handleContactSupport = () => {
    window.location.href = "/contact"
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant={variant} size={size} className={`${className} group`} disabled={isProcessing}>
            {isProcessing ? "Processing..." : "Buy PIN"}
            <ChevronDown className="ml-2 h-4 w-4 transition-transform group-data-[state=open]:rotate-180" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onClick={handlePayment} className="cursor-pointer">
            <CreditCard className="mr-2 h-4 w-4" />
            <span>Make Payment</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleContactSupport} className="cursor-pointer">
            <MessageCircle className="mr-2 h-4 w-4" />
            <span>Contact Support</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={showSuccess} onOpenChange={setShowSuccess}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
            </div>
            <DialogTitle className="text-center">Payment Successful!</DialogTitle>
            <DialogDescription className="text-center">
              Thank you for purchasing {courseTitle}. Here is your course PIN:
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center space-y-4">
            <div className="rounded-lg bg-blue-50 p-6 text-center">
              <p className="text-sm font-medium text-gray-600 mb-2">Your Course PIN</p>
              <p className="text-3xl font-bold text-blue-600 tracking-wider">11223</p>
            </div>
            <p className="text-sm text-gray-500 text-center">
              Please save this PIN. You'll need it to access the course content.
            </p>
            <Button onClick={() => setShowSuccess(false)} className="w-full">
              Got it, thanks!
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
