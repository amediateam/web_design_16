import React,{useState} from 'react';
import {normalizeQuery} from '../../utils/text.js';
import {searchRestaurants} from '../../services/restaurants.js';
export default function RestaurantSearch(){
 const [query,setQuery]=useState(''),[status,setStatus]=useState('');
 function submit(e){e.preventDefault();const value=normalizeQuery(query);setStatus(value?searchRestaurants(value).message:'Enter a restaurant name.')}
 return <form onSubmit={submit}><label htmlFor="restaurant">Restaurant name</label><div className="form-row"><input id="restaurant" value={query} onChange={e=>{setQuery(e.target.value);setStatus('')}}/><button className="button">Check availability</button></div><p role="status">{status}</p></form>
}
