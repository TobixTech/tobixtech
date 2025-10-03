"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { CreditCard, ChevronDown, Mail } from "lucide-react"
import { usePaystackPayment } from "react-paystack"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface PaystackPaymentProps {
  courseId: string
  courseName: string
  amount: number
  onSuccess?: () => void
}

export function PaystackPayment({ courseId, courseName, amount, onSuccess }: PaystackPaymentProps) {
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [generatedPin, setGeneratedPin] = useState("")

  const config = {
    reference: new Date().getTime().toString(),
    email: "student@example.com",
    amount: amount * 100, // Amount in kobo
    publicKey: "pk_test_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx", // Replace with your Paystack public key
  }

  const initializePayment = usePaystackPayment(config)

  const handleSuccess = () => {
    setGeneratedPin("11223")
    setShowSuccessModal(true)
    if (onSuccess) {
      setTimeout(() => {
        onSuccess()
      }, 2000)
    }
  }

  const handleClose = () => {
    console.log("Payment closed")
  }

  const handlePayment = () => {
    initializePayment({ onSuccess: handleSuccess, onClose: handleClose })
  }

  const handleContactSupport = () => {
    const subject = encodeURIComponent(`Course Access Request: ${courseName}`)
    const body = encodeURIComponent(
      `Hello Tobix Technology Support Team,

I would like to request access to the ${courseName} course.

Please provide me with payment instructions and course PIN details.

Thank you!`,
    )
    window.open(
      `https://mail.google.com/mail/?view=cm&fs=1&to=support@tobixtech.com&su=${subject}&body=${body}`,
      "_blank",
    )
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="lg" className="w-full">
            <CreditCard className="mr-2 h-5 w-5" />
            Buy PIN
            <ChevronDown className="ml-2 h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56">
          <DropdownMenuItem onClick={handlePayment}>
            <CreditCard className="mr-2 h-4 w-4" />
            Make Payment
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleContactSupport}>
            <Mail className="mr-2 h-4 w-4" />
            Contact Support
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={showSuccessModal} onOpenChange={setShowSuccessModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Payment Successful! 🎉</DialogTitle>
            <DialogDescription>Thank you for purchasing {courseName}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Alert>
              <AlertDescription>Your course PIN has been generated. Please save it for future access.</AlertDescription>
            </Alert>
            <div className="p-4 bg-muted rounded-lg text-center">
              <p className="text-sm text-muted-foreground mb-2">Your Course PIN</p>
              <p className="text-3xl font-bold tracking-wider">{generatedPin}</p>
            </div>
            <p className="text-sm text-muted-foreground text-center">
              The form will automatically fill with your PIN...
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
