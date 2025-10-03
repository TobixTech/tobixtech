"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { CreditCard, MessageCircle, Check, ChevronDown } from "lucide-react"

interface PaystackPaymentProps {
  amount: number
  courseName: string
  pin: string
}

declare global {
  interface Window {
    PaystackPop?: {
      setup: (config: {
        key: string
        email: string
        amount: number
        ref: string
        onClose: () => void
        callback: (response: { reference: string }) => void
      }) => {
        openIframe: () => void
      }
    }
  }
}

export function PaystackPayment({ amount, courseName, pin }: PaystackPaymentProps) {
  const [showSuccessDialog, setShowSuccessDialog] = useState(false)
  const [email, setEmail] = useState("")

  const handlePayment = () => {
    const userEmail = prompt("Please enter your email address:")
    if (!userEmail) return

    setEmail(userEmail)

    const handler = window.PaystackPop?.setup({
      key: "pk_test_9c9c9c9c9c9c9c9c9c9c9c9c", // Test public key
      email: userEmail,
      amount: amount * 100, // Amount in kobo
      ref: "TOBIX-" + Math.floor(Math.random() * 1000000000 + 1),
      onClose: () => {
        alert("Transaction was not completed, window closed.")
      },
      callback: (response) => {
        setShowSuccessDialog(true)
      },
    })

    handler?.openIframe()
  }

  const handleContactSupport = () => {
    window.open("https://wa.me/1234567890?text=Hello, I need help with " + courseName, "_blank")
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="lg" className="w-full sm:w-auto group">
            <CreditCard className="mr-2 h-5 w-5" />
            Buy PIN
            <ChevronDown className="ml-2 h-4 w-4 transition-transform group-data-[state=open]:rotate-180" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onClick={handlePayment} className="cursor-pointer">
            <CreditCard className="mr-2 h-4 w-4" />
            Make Payment
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleContactSupport} className="cursor-pointer">
            <MessageCircle className="mr-2 h-4 w-4" />
            Contact Support
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
              <Check className="h-6 w-6 text-green-600" />
            </div>
            <DialogTitle className="text-center">Payment Successful!</DialogTitle>
            <DialogDescription className="text-center">Thank you for your purchase of {courseName}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-lg border bg-muted p-4">
              <p className="text-sm font-medium text-muted-foreground mb-2">Your Course PIN:</p>
              <p className="text-2xl font-bold tracking-wider text-center bg-background p-3 rounded border-2 border-primary">
                {pin}
              </p>
            </div>
            <div className="text-sm text-muted-foreground space-y-2">
              <p>
                ✓ A confirmation email has been sent to: <strong>{email}</strong>
              </p>
              <p>✓ Please save this PIN to access the course content</p>
              <p>✓ You can enter the PIN on the course page to unlock all modules</p>
            </div>
            <Button onClick={() => setShowSuccessDialog(false)} className="w-full">
              Got it!
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
