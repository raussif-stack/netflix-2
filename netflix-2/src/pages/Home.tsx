import { motion } from 'motion/react'

export default function Home() {
  return (
    <motion.section className="foundation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
      <p className="eyebrow">NETFLIX 2%</p>
      <h1>Nova plataforma</h1>
      <p>A fundação da aplicação está pronta. O catálogo original será integrado na próxima fase.</p>
    </motion.section>
  )
}

