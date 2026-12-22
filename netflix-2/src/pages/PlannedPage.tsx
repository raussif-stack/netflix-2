import { Link } from 'react-router'

export default function PlannedPage({ title, missing = false }: { title: string; missing?: boolean }) {
  return (
    <section className="foundation">
      <h1>{title}</h1>
      <p>{missing ? 'Este endereço não foi encontrado.' : 'Esta página está prevista para uma próxima fase.'}</p>
      <Link to="/">Voltar ao início</Link>
    </section>
  )
}

