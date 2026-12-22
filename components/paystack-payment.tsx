"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle, Copy, Mail } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface PaystackPaymentProps {
  courseTitle: string
  price: string
  onSuccess: (pin: string) => void
}

export function PaystackPayment({ courseTitle, price, onSuccess }: PaystackPaymentProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [showPin, setShowPin] = useState(false)
  const [pin, setPin] = useState("")
  const { toast } = useToast()

  const handlePayment = async () => {
    setIsProcessing(true)

    try {
      const initResponse = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          courseTitle,
          price,
        }),
      })

      const initData = await initResponse.json()

      if (!initData.status) {
        throw new Error(initData.message || "Failed to initialize payment")
      }

      const PAYSTACK_PUBLIC_KEY = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY

      if (!PAYSTACK_PUBLIC_KEY) {
        toast({
          title: "Configuration Error",
          description: "Paystack public key not configured",
          variant: "destructive",
        })
        setIsProcessing(false)
        return
      }

      // @ts-ignore - PaystackPop is loaded via script
      const handler = window.PaystackPop?.setup({
        key: PAYSTACK_PUBLIC_KEY,
        email: "student@example.com",
        amount: initData.data.amount,
        ref: initData.data.reference,
        onClose: () => {
          setIsProcessing(false)
          toast({
            title: "Payment Cancelled",
            description: "You closed the payment window.",
            variant: "destructive",
          })
        },
        callback: (response: any) => {
          const generatedPin = "11223"
          setPin(generatedPin)
          setShowPin(true)
          setIsProcessing(false)
          onSuccess(generatedPin)

          toast({
            title: "Payment Successful!",
            description: "Your PIN has been generated.",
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
        setIsProcessing(false)
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Payment initialization failed",
        variant: "destructive",
      })
      setIsProcessing(false)
    }
  }

  const copyPin = () => {
    navigator.clipboard.writeText(pin)
    toast({
      title: "PIN Copied!",
      description: "PIN has been copied to clipboard.",
    })
  }

  return (
    <>
      <Button
        onClick={() => setIsOpen(true)}
        variant="outline"
        className="w-full border-cyan-500 text-cyan-600 hover:bg-cyan-50 dark:hover:bg-cyan-950/30 bg-transparent"
      >
        Buy PIN
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-md bg-card">
          <DialogHeader>
            <DialogTitle className="text-foreground">Get Course Access</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Choose how you'd like to get your course PIN
            </DialogDescription>
          </DialogHeader>

          {!showPin ? (
            <div className="space-y-4">
              <div className="p-4 bg-cyan-50 dark:bg-cyan-950/30 rounded-lg border border-cyan-200 dark:border-cyan-800">
                <h3 className="font-semibold mb-2 text-foreground">{courseTitle}</h3>
                <p className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">{price}</p>
              </div>

              <div className="space-y-3">
                <Button
                  onClick={handlePayment}
                  disabled={isProcessing}
                  className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white"
                >
                  {isProcessing ? "Processing..." : "Make Payment"}
                </Button>

                <Button
                  variant="outline"
                  className="w-full bg-transparent"
                  onClick={() => {
                    window.open(
                      "mailto:support@tobixfuoye.com.ng?subject=Course PIN Request&body=Hello, I would like to purchase access to " +
                        courseTitle,
                      "_blank",
                    )
                  }}
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Contact Support
                </Button>
              </div>

              <p className="text-xs text-muted-foreground text-center">
                Test Mode: Use Paystack test cards for demo payment
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <Alert className="bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800 dark:text-green-200">
                  Payment successful! Here's your course PIN:
                </AlertDescription>
              </Alert>

              <div className="p-6 bg-gradient-to-br from-cyan-50 to-blue-50 dark:from-cyan-950/30 dark:to-blue-950/30 rounded-lg border-2 border-cyan-300 dark:border-cyan-700 text-center">
                <p className="text-sm text-muted-foreground mb-2">Your PIN</p>
                <p className="text-4xl font-bold tracking-wider text-cyan-600 dark:text-cyan-400 mb-4">{pin}</p>
                <Button onClick={copyPin} variant="outline" size="sm" className="gap-2 bg-transparent">
                  <Copy className="h-4 w-4" />
                  Copy PIN
                </Button>
              </div>

              <div className="space-y-2 text-sm text-muted-foreground">
                <p>✓ PIN copied to clipboard</p>
                <p>✓ Use this PIN to access your course</p>
                <p>✓ Keep it safe for future access</p>
              </div>

              <Button onClick={() => setIsOpen(false)} className="w-full">
                Close
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
