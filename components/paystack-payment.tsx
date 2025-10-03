"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Card } from "@/components/ui/card"
import { ShoppingCart, Mail, CreditCard, Copy, Check, ChevronDown } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface PaystackPaymentProps {
  courseId: string
  courseName: string
  amount: number
  onSuccess: (pin: string) => void
}

export function PaystackPayment({ courseId, courseName, amount, onSuccess }: PaystackPaymentProps) {
  const [showPaymentDialog, setShowPaymentDialog] = useState(false)
  const [showPinDialog, setShowPinDialog] = useState(false)
  const [pin, setPin] = useState("11223")
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  const handlePayment = () => {
    setShowPaymentDialog(true)

    // Paystack test public key - replace with your actual test key
    const paystackPublicKey = "pk_test_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

    // @ts-ignore - Paystack is loaded from CDN
    const handler = window.PaystackPop?.setup({
      key: paystackPublicKey,
      email: "customer@email.com",
      amount: amount * 100, // Convert to kobo
      currency: "NGN",
      ref: `${courseId}-${Date.now()}`,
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
        setShowPaymentDialog(false)
        setShowPinDialog(true)
        toast({
          title: "Payment Successful!",
          description: "Your course PIN is now available.",
        })
      },
      onClose: () => {
        setShowPaymentDialog(false)
      },
    })

    handler?.openIframe()
  }

  const handleContactSupport = () => {
    const subject = encodeURIComponent(`Support Request - ${courseName}`)
    const body = encodeURIComponent(
      `Hello Tobix Technology,\n\nI need assistance with the ${courseName} course.\n\nPlease help me with:`,
    )
    window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=tobixtech@gmail.com&su=${subject}&body=${body}`)
  }

  const handleCopyPin = () => {
    navigator.clipboard.writeText(pin)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast({
      title: "PIN Copied!",
      description: "Paste it in the PIN field to access the course.",
    })
  }

  const handleUsePin = () => {
    onSuccess(pin)
    setShowPinDialog(false)
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white font-semibold shadow-lg">
            <ShoppingCart className="h-5 w-5 mr-2" />
            Buy PIN
            <ChevronDown className="h-4 w-4 ml-2" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="center">
          <DropdownMenuItem onClick={handlePayment} className="cursor-pointer py-3">
            <CreditCard className="h-4 w-4 mr-2 text-cyan-500" />
            <span>Make Payment</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleContactSupport} className="cursor-pointer py-3">
            <Mail className="h-4 w-4 mr-2 text-blue-500" />
            <span>Contact Support</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Payment Processing Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Processing Payment</DialogTitle>
            <DialogDescription>Complete your payment in the Paystack window. This is a test payment.</DialogDescription>
          </DialogHeader>
          <div className="text-center py-6">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-500 mx-auto mb-4"></div>
            <p className="text-sm text-muted-foreground">
              Test Card: 4084 0840 8408 4081
              <br />
              CVV: 408 | Expiry: 12/25
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* PIN Display Dialog */}
      <Dialog open={showPinDialog} onOpenChange={setShowPinDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center text-2xl">🎉 Payment Successful!</DialogTitle>
            <DialogDescription className="text-center">
              Here's your course PIN. Save it for future access.
            </DialogDescription>
          </DialogHeader>
          <Card className="p-6 bg-gradient-to-br from-cyan-50 to-blue-50 dark:from-cyan-900/20 dark:to-blue-900/20 border-2 border-cyan-200 dark:border-cyan-800">
            <div className="text-center mb-4">
              <p className="text-sm text-muted-foreground mb-2">Your Course PIN</p>
              <div className="bg-white dark:bg-slate-800 rounded-lg p-4 border-2 border-dashed border-cyan-300 dark:border-cyan-700">
                <p className="text-4xl font-bold tracking-widest text-cyan-600 dark:text-cyan-400">{pin}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleCopyPin} variant="outline" className="flex-1 bg-transparent">
                {copied ? (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 mr-2" />
                    Copy PIN
                  </>
                )}
              </Button>
              <Button
                onClick={handleUsePin}
                className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600"
              >
                Use PIN Now
              </Button>
            </div>
          </Card>
          <p className="text-xs text-center text-muted-foreground">
            💡 You can use this PIN anytime to access the course
          </p>
        </DialogContent>
      </Dialog>
    </>
  )
}
