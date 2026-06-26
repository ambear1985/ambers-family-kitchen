import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { supabase, isSupabaseConfigured } from './supabaseClient'
import './styles.css'

const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']

const fallbackRecipes = [
  { id: 'local-1', name: 'Slow Cooker Mississippi Pot Roast', category: 'Comfort Food', protein: 'Beef', method: 'Slow Cooker', prep_time: '10 min', cook_time: '8 hr', servings: 8, budget: '$$', estimated_cost: 28, kid_rating: 5, leftover_rating: 5, freezer_friendly: true, favorite: true, ingredients: ['3–4 lb chuck roast','1 packet ranch seasoning','1 packet au jus gravy mix','1 stick butter','6 pepperoncini peppers'], instructions: ['Place roast in slow cooker.','Sprinkle seasoning packets over top.','Add butter and pepperoncini.','Cook on low 8 hours.','Shred and serve.'], sides: ['Mashed potatoes','Green beans'], tags: ['crockpot','beef'] },
  { id: 'local-2', name: 'One-Pot Cheeseburger Pasta', category: 'Pasta', protein: 'Beef', method: 'Stovetop', prep_time: '10 min', cook_time: '20 min', servings: 6, budget: '$', estimated_cost: 15, kid_rating: 5, leftover_rating: 4, freezer_friendly: false, favorite: true, ingredients: ['1 lb ground beef','1 small onion','2 cups beef broth','2 cups milk','12 oz pasta shells','2 cups cheddar cheese'], instructions: ['Brown beef and onion.','Add broth, milk, and pasta.','Simmer until pasta is tender.','Stir in cheese.'], sides: ['Broccoli','Garlic bread'], tags: ['cheap','30-minute'] }
]

function App(){
  const [active, setActive] = useState('dashboard')
  const [recipes, setRecipes] = useState([])
  const [mealPlan, setMealPlan] = useState([])
  const [pantry, setPantry] = useState([])
  const [query, setQuery] = useState('')
  const [protein, setProtein] = useState('')
  const [method, setMethod] = useState('')
  const [budget, setBudget] = useState('')
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')

  useEffect(() => { loadData() }, [])

  async function loadData(){
    setLoading(true)
    if(!isSupabaseConfigured){
      setRecipes(fallbackRecipes)
      setMealPlan(days.map(day => ({ day, recipe_id: null, note: '' })))
      setPantry([{id:'p1',item:'Rice',category:'Pantry',quantity:'1 bag'},{id:'p2',item:'Ground beef',category:'Freezer',quantity:'2 lb'}])
      setNotice('Demo mode: add your Supabase URL and anon key in .env to save across devices.')
      setLoading(false)
      return
    }

    const [recipeRes, planRes, pantryRes] = await Promise.all([
      supabase.from('recipes').select('*').order('created_at', { ascending: false }),
      supabase.from('meal_plan').select('*').order('created_at', { ascending: true }),
      supabase.from('pantry').select('*').order('created_at', { ascending: false })
    ])

    if(recipeRes.error || planRes.error || pantryRes.error){
      setNotice('Supabase is connected, but something went wrong. Check your table schema and env keys.')
    }

    setRecipes(recipeRes.data || [])
    setMealPlan(planRes.data?.length ? planRes.data : days.map(day => ({ day, recipe_id: null, note: '' })))
    setPantry(pantryRes.data || [])
    setLoading(false)
  }

  const filteredRecipes = useMemo(() => recipes.filter(r => {
    const blob = JSON.stringify(r).toLowerCase()
    return (!query || blob.includes(query.toLowerCase())) &&
      (!protein || r.protein === protein) &&
      (!method || r.method === method) &&
      (!budget || r.budget === budget)
  }), [recipes, query, protein, method, budget])

  const plannedRecipes = useMemo(() => mealPlan.map(p => recipes.find(r => r.id === p.recipe_id)).filter(Boolean), [mealPlan, recipes])
  const weekCost = plannedRecipes.reduce((sum, r) => sum + Number(r.estimated_cost || 0), 0)

  async function addRecipe(recipe){
    if(!isSupabaseConfigured){
      setRecipes(prev => [{...recipe, id: Date.now().toString()}, ...prev])
      return
    }
    const { data, error } = await supabase.from('recipes').insert(recipe).select().single()
    if(error) return setNotice(error.message)
    setRecipes(prev => [data, ...prev])
  }

  async function toggleFavorite(recipe){
    const favorite = !recipe.favorite
    setRecipes(prev => prev.map(r => r.id === recipe.id ? {...r, favorite} : r))
    if(isSupabaseConfigured){
      await supabase.from('recipes').update({ favorite }).eq('id', recipe.id)
    }
  }

  async function updatePlan(day, recipe_id, note){
    setMealPlan(prev => prev.map(p => p.day === day ? {...p, recipe_id, note: note ?? p.note} : p))
    if(isSupabaseConfigured){
      await supabase.from('meal_plan').upsert({ day, recipe_id: recipe_id || null, note: note ?? mealPlan.find(p=>p.day===day)?.note ?? '' }, { onConflict: 'day' })
    }
  }

  async function addPantry(item){
    if(!item.item) return
    if(!isSupabaseConfigured){
      setPantry(prev => [{...item, id: Date.now().toString()}, ...prev])
      return
    }
    const { data, error } = await supabase.from('pantry').insert(item).select().single()
    if(error) return setNotice(error.message)
    setPantry(prev => [data, ...prev])
  }

  async function removePantry(id){
    setPantry(prev => prev.filter(p => p.id !== id))
    if(isSupabaseConfigured) await supabase.from('pantry').delete().eq('id', id)
  }

  async function importRecipeFromUrl(url){
    const imported = await parseRecipeUrl(url)
    await addRecipe(imported)
  }

  const proteins = [...new Set(recipes.map(r => r.protein).filter(Boolean))].sort()
  const methods = [...new Set(recipes.map(r => r.method).filter(Boolean))].sort()

  if(loading) return <div className="loading">Loading Family Kitchen...</div>

  return <div className="app">
    <aside className="sidebar">
      <div className="brand"><div className="brandMark">AFK</div><div><h1>Amber's Family Kitchen</h1><p>Meal plans without the mental load.</p></div></div>
      {[
        ['dashboard','🏠 Dashboard'],['recipes','📖 Recipe Library'],['planner','📅 Weekly Plan'],['grocery','🛒 Grocery List'],['pantry','🥫 Pantry + Freezer'],['favorites','⭐ Family Favorites']
      ].map(([id,label]) => <button key={id} className={`nav ${active===id?'active':''}`} onClick={()=>setActive(id)}>{label}</button>)}
    </aside>

    <main>
      {notice && <div className="notice">{notice}</div>}
      {active === 'dashboard' && <Dashboard recipes={recipes} weekCost={weekCost} setActive={setActive} />}
      {active === 'recipes' && <RecipeLibrary recipes={filteredRecipes} allRecipes={recipes} query={query} setQuery={setQuery} protein={protein} setProtein={setProtein} method={method} setMethod={setMethod} budget={budget} setBudget={setBudget} proteins={proteins} methods={methods} addRecipe={addRecipe} importRecipeFromUrl={importRecipeFromUrl} toggleFavorite={toggleFavorite} />}
      {active === 'planner' && <WeeklyPlanner days={days} recipes={recipes} mealPlan={mealPlan} updatePlan={updatePlan} weekCost={weekCost} />}
      {active === 'grocery' && <GroceryList recipes={plannedRecipes} />}
      {active === 'pantry' && <Pantry pantry={pantry} addPantry={addPantry} removePantry={removePantry} />}
      {active === 'favorites' && <section><Header eyebrow="Meals worth repeating" title="Family Favorites"/><div className="cards">{recipes.filter(r=>r.favorite || r.kid_rating >= 5).map(r => <RecipeCard key={r.id} recipe={r} toggleFavorite={toggleFavorite} />)}</div></section>}
    </main>
  </div>
}

function Dashboard({recipes, weekCost, setActive}){
  const favorites = recipes.filter(r=>r.favorite || r.kid_rating >= 5)
  return <section>
    <div className="hero">
      <div><h2>Plan dinner in minutes.</h2><p>Save favorite meals, import recipes from websites, build a weekly plan, and generate a grocery list automatically.</p><div className="heroActions"><button onClick={()=>setActive('planner')}>Plan This Week</button><button className="ghost" onClick={()=>setActive('recipes')}>Browse Recipes</button></div></div>
      <div className="heroCard"><span>This Week</span><strong>${weekCost.toFixed(0)}</strong><small>estimated planned meal cost</small></div>
    </div>
    <div className="stats"><Stat n={recipes.length} label="Recipes"/><Stat n={favorites.length} label="Favorites"/><Stat n={recipes.filter(r=>r.freezer_friendly).length} label="Freezer Friendly"/><Stat n={recipes.filter(r=>r.budget==='$').length} label="Budget Meals"/></div>
    <Header eyebrow="Quick picks" title="Family favorites" />
    <div className="cards">{favorites.slice(0,4).map(r => <RecipeCard key={r.id} recipe={r} />)}</div>
  </section>
}
function Stat({n,label}){ return <div><strong>{n}</strong><span>{label}</span></div> }
function Header({eyebrow,title}){ return <div className="topbar"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div></div> }

function RecipeLibrary(props){
  const [showAdd, setShowAdd] = useState(false)
  const [importUrl, setImportUrl] = useState('')
  const [importing, setImporting] = useState(false)
  return <section>
    <div className="topbar"><div><span className="eyebrow">Searchable library</span><h2>Recipe Library</h2></div><div className="topActions"><button onClick={async()=>{ if(!importUrl) return; setImporting(true); await props.importRecipeFromUrl(importUrl); setImporting(false); setImportUrl('') }}>{importing?'Importing...':'Import URL'}</button><button onClick={()=>setShowAdd(!showAdd)}>+ Add Recipe</button></div></div>
    <input value={importUrl} onChange={e=>setImportUrl(e.target.value)} placeholder="Paste recipe URL to import..." />
    {showAdd && <AddRecipeForm addRecipe={props.addRecipe} />}
    <div className="filters"><input value={props.query} onChange={e=>props.setQuery(e.target.value)} placeholder="Search recipes, ingredients, tags..."/><select value={props.protein} onChange={e=>props.setProtein(e.target.value)}><option value="">All proteins</option>{props.proteins.map(x=><option key={x}>{x}</option>)}</select><select value={props.method} onChange={e=>props.setMethod(e.target.value)}><option value="">All methods</option>{props.methods.map(x=><option key={x}>{x}</option>)}</select><select value={props.budget} onChange={e=>props.setBudget(e.target.value)}><option value="">All budgets</option><option>$</option><option>$$</option><option>$$$</option></select></div>
    <div className="cards">{props.recipes.map(r => <RecipeCard key={r.id} recipe={r} toggleFavorite={props.toggleFavorite} />)}</div>
  </section>
}

function AddRecipeForm({addRecipe}){
  const [form, setForm] = useState({name:'', category:'Family Meal', protein:'Flexible', method:'Stovetop', prep_time:'10 min', cook_time:'30 min', servings:6, budget:'$$', estimated_cost:20, ingredients:'', instructions:''})
  function set(k,v){ setForm({...form,[k]:v}) }
  async function submit(e){
    e.preventDefault()
    await addRecipe({...form, ingredients: form.ingredients.split('\n').filter(Boolean), instructions: form.instructions.split('\n').filter(Boolean), sides:[], tags:[], kid_rating:4, leftover_rating:4, freezer_friendly:false, favorite:false})
    setForm({...form, name:'', ingredients:'', instructions:''})
  }
  return <form className="inlineForm" onSubmit={submit}>
    <input value={form.name} onChange={e=>set('name',e.target.value)} placeholder="Recipe name" required />
    <input value={form.category} onChange={e=>set('category',e.target.value)} placeholder="Category" />
    <input value={form.protein} onChange={e=>set('protein',e.target.value)} placeholder="Protein" />
    <input value={form.estimated_cost} onChange={e=>set('estimated_cost',Number(e.target.value))} type="number" placeholder="Estimated cost" />
    <textarea value={form.ingredients} onChange={e=>set('ingredients',e.target.value)} placeholder="Ingredients, one per line" />
    <textarea value={form.instructions} onChange={e=>set('instructions',e.target.value)} placeholder="Instructions, one step per line" />
    <button>Save Recipe</button>
  </form>
}

function RecipeCard({recipe, toggleFavorite}){
  return <div className="card"><div className="cardImage"><span>{recipe.method}</span></div><div className="cardBody"><h3>{recipe.name}</h3><small>{recipe.category} • {recipe.protein}</small><div className="pills"><span className="pill gold">{recipe.budget}</span><span className="pill">{recipe.prep_time} prep</span><span className="pill">{recipe.cook_time} cook</span><span className="pill">${Number(recipe.estimated_cost||0).toFixed(0)}</span>{recipe.freezer_friendly && <span className="pill">Freezer</span>}{recipe.favorite && <span className="pill gold">Favorite</span>}</div><details><summary>View recipe</summary><h4>Ingredients</h4><ul>{(recipe.ingredients||[]).map((i,idx)=><li key={idx}>{i}</li>)}</ul><h4>Instructions</h4><ol>{(recipe.instructions||[]).map((i,idx)=><li key={idx}>{i}</li>)}</ol>{recipe.source_url && <a href={recipe.source_url} target="_blank">Original recipe</a>} {toggleFavorite && <p><button className="ghost" onClick={()=>toggleFavorite(recipe)}>{recipe.favorite?'Remove Favorite':'Mark Favorite'}</button></p>}</details></div></div>
}

function WeeklyPlanner({days, recipes, mealPlan, updatePlan, weekCost}){
  return <section><Header eyebrow="Simple planning" title="Weekly Meal Plan"/><div className="budgetBanner"><span>Estimated week total</span><strong>${weekCost.toFixed(0)}</strong></div><div className="planner">{days.map(day => { const row = mealPlan.find(p=>p.day===day) || {day}; const recipe = recipes.find(r=>r.id===row.recipe_id); return <div className="plannerRow" key={day}><div className="dayBadge">{day.slice(0,3)}</div><select value={row.recipe_id||''} onChange={e=>updatePlan(day, e.target.value, row.note)}><option value="">Choose meal...</option>{recipes.map(r=><option value={r.id} key={r.id}>{r.name}</option>)}</select><input value={row.note||''} onChange={e=>updatePlan(day,row.recipe_id,e.target.value)} placeholder="Side or note"/><strong>${Number(recipe?.estimated_cost||0).toFixed(0)}</strong></div> })}</div></section>
}

function GroceryList({recipes}){
  const items = recipes.flatMap(r => r.ingredients || [])
  return <section><Header eyebrow="Generated automatically" title="Grocery List"/><div className="grocerySection"><ul>{items.length ? items.map((i,idx)=><li key={idx}><input type="checkbox"/> {i}</li>) : <li>No meals selected yet.</li>}</ul></div></section>
}

function Pantry({pantry, addPantry, removePantry}){
  const [item,setItem] = useState(''); const [category,setCategory] = useState('Pantry'); const [quantity,setQuantity] = useState('')
  return <section><Header eyebrow="Use what you already have" title="Pantry + Freezer Inventory"/><div className="pantryForm"><input value={item} onChange={e=>setItem(e.target.value)} placeholder="Item"/><select value={category} onChange={e=>setCategory(e.target.value)}><option>Pantry</option><option>Fridge</option><option>Freezer</option><option>Spices</option></select><input value={quantity} onChange={e=>setQuantity(e.target.value)} placeholder="Quantity"/><button onClick={()=>{addPantry({item,category,quantity}); setItem(''); setQuantity('')}}>Add</button></div><table><thead><tr><th>Item</th><th>Category</th><th>Quantity</th><th></th></tr></thead><tbody>{pantry.map(p=><tr key={p.id}><td>{p.item}</td><td>{p.category}</td><td>{p.quantity}</td><td><button className="ghost" onClick={()=>removePantry(p.id)}>Remove</button></td></tr>)}</tbody></table></section>
}

async function parseRecipeUrl(url){
  const res = await fetch(`https://r.jina.ai/http://${url.replace(/^https?:\/\//,'')}`)
  const text = await res.text()
  const lines = text.split('\n').map(x=>x.trim()).filter(Boolean)
  const title = (lines.find(l=>l.startsWith('# ')) || '# Imported Recipe').replace('# ','')
  const ingredients = lines.filter(l => /^[-*•]?\s*(\d|½|¼|¾|⅓|⅔|one|two|three|a |an )/i.test(l) && l.length < 140).slice(0,30)
  const instructions = lines.filter(l => /^(\d+\.|step\s+\d+|[-*•])\s*/i.test(l) && l.length > 20).slice(0,20)
  return { name:title, category:'Imported Recipe', protein:'Flexible', method:'Review needed', prep_time:'Review needed', cook_time:'Review needed', servings:6, budget:'$$', estimated_cost:20, kid_rating:4, leftover_rating:4, freezer_friendly:false, favorite:false, ingredients: ingredients.length ? ingredients : ['Review source URL and add ingredients'], instructions: instructions.length ? instructions : ['Review source URL and add instructions'], sides:[], tags:['imported'], source_url:url }
}

createRoot(document.getElementById('root')).render(<App />)
