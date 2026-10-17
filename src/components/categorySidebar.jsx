import { useEffect, useState } from 'react'

export default function CategorySidebar({ categories }) {
  const [active, setActive] = useState(categories[0]?.id ?? null)

  useEffect(() => {
    const sections = categories
      .map((category) => document.getElementById(category.id))
      .filter(Boolean)

    const onScroll = () => {
      const pos = window.scrollY + 120
      let currentId = null
      sections.forEach((section) => {
        if (section.offsetTop <= pos) currentId = section.id
      })
      if (currentId) setActive(currentId)
    }

    window.addEventListener('scroll', onScroll)
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [categories])

  return (
    <aside className="category-sidebar">
      <h3>Categorías</h3>
      <ul>
        {categories.map((category) => (
          <li key={category.id}>
            <a href={`#${category.id}`} className={active === category.id ? 'active' : ''}>
              {category.title}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  )
}
