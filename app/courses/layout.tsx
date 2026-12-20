import Script from "next/script"

// Only the course checkout uses the inline payment widget.
export default function CourseLayout({children}:{children:React.ReactNode}){
  return <><Script src="https://js.paystack.co/v1/inline.js" strategy="afterInteractive"/>{children}</>
}
