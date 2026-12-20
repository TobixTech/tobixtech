
// Only the course checkout uses the inline payment widget.
export default function CourseLayout({children}:{children:React.ReactNode}){
  return <><script src="https://js.paystack.co/v1/inline.js" async></script>{children}</>
}
