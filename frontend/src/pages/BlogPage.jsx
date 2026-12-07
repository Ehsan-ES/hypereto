import React from "react";
import { useCmsData } from "../storefront/CmsContext.jsx";
import { imageUrl } from "../data.js";
import MaterialIcon from "../components/MaterialIcon.jsx";

export default function BlogPage({ selectedBlog, onSelect, onBack }) {
  const { blogs } = useCmsData();
  if (selectedBlog) {
    return <main className="container blog-page blog-reading-page"><button className="blog-back" onClick={onBack}><MaterialIcon name="chevron_right" size={16} /> بازگشت به مجله</button><article className="blog-article"><img className="blog-article-image" src={imageUrl(selectedBlog.image, 1400)} alt={selectedBlog.title} /><div className="blog-article-content"><span className="blog-article-category"><MaterialIcon name="menu_book" size={15} /> {selectedBlog.category}</span><h1>{selectedBlog.title}</h1><div className="blog-article-meta"><span>{selectedBlog.date}</span><span>{selectedBlog.time}</span></div><p className="blog-article-excerpt">{selectedBlog.excerpt}</p><div className="blog-article-body">{selectedBlog.body.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div><button className="blog-back blog-back-bottom" onClick={onBack}><MaterialIcon name="chevron_right" size={16} /> همه‌ی مقاله‌ها</button></div></article></main>;
  }
  return <main className="container blog-page"><div className="breadcrumb"><span>خانه</span><MaterialIcon name="chevron_left" size={14} /><b>مجله هایپرتو</b></div><section className="blog-hero"><span className="section-kicker">الهام برای روزهای بهتر</span><h1>مجله‌ی هایپرتو</h1><p>ایده‌ها، طعم‌ها و انتخاب‌هایی برای زندگی تازه‌تر.</p></section><div className="blog-grid full-blog-grid">{blogs.map((blog) => <article className="blog-card" key={blog.id || blog.title}><div className="blog-image"><img src={imageUrl(blog.image, 600)} alt={blog.title} /><span>{blog.category}</span></div><div className="blog-copy"><span className="blog-date">{blog.date} <i /> {blog.time}</span><h3>{blog.title}</h3><p className="blog-excerpt">{blog.excerpt}</p><button onClick={() => onSelect(blog)}>ادامه‌ی مطلب <MaterialIcon name="arrow_back" size={14} /></button></div></article>)}</div></main>;
}
