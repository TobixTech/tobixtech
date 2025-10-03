"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { CreditCard, ChevronDown, Mail, Copy, Check } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useToast } from "@/hooks/use-toast"

interface PaystackPaymentProps {
  courseId: string
  courseName: string
  amount: number
  onSuccess?: () => void
}

export function PaystackPayment({ courseId, courseName, amount, onSuccess }: PaystackPaymentProps) {
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [generatedPin, setGeneratedPin] = useState("")
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  const handlePayment = () => {
    // Check if we're in the browser
    if (typeof window === "undefined") return

    // Initialize Paystack payment using the inline script method
    // @ts-ignore - PaystackPop is loaded from CDN in layout
    const handler = window.PaystackPop?.setup({
      key: "pk_test_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx", // Replace with your actual Paystack public key
      email: "student@example.com",
      amount: amount * 100, // Amount in kobo
      currency: "NGN",
      ref: `${courseId}-${new Date().getTime()}`,
      metadata: {
        custom_fields: [
          {
            display_name: "Course",
            variable_name: "course",
            value: courseName,
          },
        ],
      },
      callback: (response: any) => {
        // Payment successful
        setGeneratedPin("11223")
        setShowSuccessModal(true)
        toast({
          title: "Payment Successful! 🎉",
          description: "Your course PIN has been generated.",
        })
      },
      onClose: () => {
        toast({
          title: "Payment Cancelled",
          description: "You closed the payment window.",
          variant: "destructive",
        })
      },
    })

    if (handler) {
      handler.openIframe()
    } else {
      toast({
        title: "Error",
        description: "Payment system not loaded. Please refresh the page.",
        variant: "destructive",
      })
    }
  }

  const handleContactSupport = () => {
    const subject = encodeURIComponent(`Course Access Request: ${courseName}`)
    const body = encodeURIComponent(
      `Hello Tobix Technology Support Team,\n\nI would like to request access to the ${courseName} course.\n\nPlease provide me with payment instructions and course PIN details.\n\nThank you!`,
    )
    window.open(
      `https://mail.google.com/mail/?view=cm&fs=1&to=tobixtech@gmail.com&su=${subject}&body=${body}`,
      "_blank",
    )
  }

  const handleCopyPin = () => {
    navigator.clipboard.writeText(generatedPin)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast({
      title: "PIN Copied!",
      description: "Paste it in the PIN field to access the course.",
    })
  }

  const handleUsePinNow = () => {
    setShowSuccessModal(false)
    if (onSuccess) {
      onSuccess()
    }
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
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center text-2xl">🎉 Payment Successful!</DialogTitle>
            <DialogDescription className="text-center">Thank you for purchasing {courseName}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Alert className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
              <AlertDescription className="text-center">
                Your course PIN has been generated. Please save it for future access.
              </AlertDescription>
            </Alert>
            <div className="p-6 bg-gradient-to-br from-cyan-50 to-blue-50 dark:from-cyan-900/20 dark:to-blue-900/20 rounded-lg border-2 border-dashed border-cyan-300 dark:border-cyan-700">
              <p className="text-sm text-muted-foreground text-center mb-2">Your Course PIN</p>
              <p className="text-4xl font-bold tracking-wider text-center text-cyan-600 dark:text-cyan-400 mb-4">
                {generatedPin}
              </p>
              <div className="flex gap-2">
                <Button onClick={handleCopyPin} variant="outline" className="flex-1 bg-transparent">
                  {copied ? (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="mr-2 h-4 w-4" />
                      Copy PIN
                    </>
                  )}
                </Button>
                <Button onClick={handleUsePinNow} className="flex-1">
                  Use PIN Now
                </Button>
              </div>
            </div>
            <p className="text-xs text-center text-muted-foreground">
              💡 You can use this PIN anytime to access the course
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
